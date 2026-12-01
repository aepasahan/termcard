/**
 * The waitlist for Termcard's paid plans (termcard.dev/pricing), at api.termcard.dev.
 *
 *   POST /waitlist          { email, tiers: ["pro"|"team"|"service"], organization?, lang?, consent: true }
 *   GET  /waitlist/stats    totals per plan (public, no addresses)
 *   GET  /waitlist/export   CSV of every sign-up          (Authorization: Bearer ADMIN_TOKEN)
 *   POST /waitlist/delete   { email } removes an address   (Authorization: Bearer ADMIN_TOKEN)
 *
 * Sign-ups live in one Durable Object with SQLite storage. Only what the form asks for is kept:
 * no IP address, no browser details. Admin routes are off until the ADMIN_TOKEN secret is set.
 */

import { DurableObject } from 'cloudflare:workers';
import { validateSignup, sameSecret, toCsv, TIERS } from './validate.js';

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

export class Waitlist extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS signups (
      email TEXT PRIMARY KEY, tiers TEXT NOT NULL, organization TEXT, lang TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  }

  /** Adds an address, or adds plans to one that signed up before. */
  add({ email, tiers, organization, lang }) {
    const now = new Date().toISOString();
    const [old] = this.sql.exec('SELECT tiers, organization, lang FROM signups WHERE email = ?', email).toArray();
    const merged = [...new Set([...(old ? old.tiers.split(',') : []), ...tiers])].filter((t) => TIERS.includes(t)).join(',');
    if (old) this.sql.exec('UPDATE signups SET tiers = ?, organization = ?, lang = ?, updated_at = ? WHERE email = ?', merged, organization || old.organization, lang || old.lang, now, email);
    else this.sql.exec('INSERT INTO signups VALUES (?, ?, ?, ?, ?, ?)', email, merged, organization, lang, now, now);
  }

  stats() {
    const rows = this.sql.exec('SELECT tiers FROM signups').toArray();
    const totals = Object.fromEntries(TIERS.map((t) => [t, 0]));
    for (const { tiers } of rows) for (const t of tiers.split(',')) if (t in totals) totals[t]++;
    return { total: rows.length, ...totals };
  }

  all() {
    return this.sql.exec('SELECT * FROM signups ORDER BY created_at').toArray();
  }

  remove(email) {
    return this.sql.exec('DELETE FROM signups WHERE email = ?', String(email ?? '').trim().toLowerCase()).rowsWritten > 0;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
    const cors = allowed.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'origin' } : {};
    const list = () => env.WAITLIST.get(env.WAITLIST.idFromName('waitlist'));
    const admin = () => Boolean(env.ADMIN_TOKEN) && sameSecret((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''), env.ADMIN_TOKEN);

    if (request.method === 'OPTIONS' && url.pathname === '/waitlist') {
      if (!cors['access-control-allow-origin']) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    }

    if (request.method === 'POST' && url.pathname === '/waitlist') {
      // Browsers send an Origin; sign-ups come from termcard.dev only.
      if (!cors['access-control-allow-origin']) return json({ error: 'forbidden' }, 403);
      const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
      if (env.LIMITER && !(await env.LIMITER.limit({ key: ip })).success) return json({ error: 'too many requests, try again in a minute' }, 429, cors);
      const text = await request.text();
      if (text.length > 4096) return json({ error: 'invalid request' }, 413, cors);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: 'invalid request' }, 400, cors); }
      const { signup, error } = validateSignup(body);
      if (error) return json({ error }, 400, cors);
      await list().add(signup);
      // The same answer whether the address is new or not, so the list cannot be probed.
      return json({ ok: true }, 200, cors);
    }

    if (request.method === 'GET' && url.pathname === '/waitlist/stats') {
      return json(await list().stats(), 200, { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' });
    }

    if (url.pathname === '/waitlist/export' && request.method === 'GET') {
      if (!admin()) return json({ error: 'not found' }, 404);
      return new Response(toCsv(await list().all()), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="waitlist.csv"', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/waitlist/delete' && request.method === 'POST') {
      if (!admin()) return json({ error: 'not found' }, 404);
      let body = {};
      try { body = await request.json(); } catch { /* empty */ }
      return json({ deleted: await list().remove(body.email) });
    }

    if (url.pathname === '/') return new Response('Termcard API. See https://termcard.dev/pricing\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return json({ error: 'not found' }, 404);
  },
};
