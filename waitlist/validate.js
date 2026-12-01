/**
 * Checks a waitlist sign-up from termcard.dev/pricing. Pure (no Cloudflare APIs), so it can be
 * tested with Node. Returns { signup } or { error }.
 */

export const TIERS = ['pro', 'team', 'service'];
const LANGS = /^[a-z]{2}$/;
// Deliberately simple: one @, a dot in the domain, no spaces or control characters.
const EMAIL = /^[^\s@<>()[\]\\,;:"\u0000-\u001f]+@[^\s@<>()[\]\\,;:"\u0000-\u001f]+\.[a-z]{2,}$/i;
const clean = (value) => String(value ?? '').replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, '').trim();

export function validateSignup(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalid request' };
  // A field people never see: bots fill it in.
  if (clean(body.website)) return { error: 'invalid request' };
  if (body.consent !== true) return { error: 'consent is required' };
  const email = clean(body.email).toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'email is not valid' };
  const tiers = [...new Set(Array.isArray(body.tiers) ? body.tiers : [body.tier])].filter((t) => TIERS.includes(t));
  if (!tiers.length) return { error: `pick one of ${TIERS.join(', ')}` };
  const organization = clean(body.organization).slice(0, 120);
  const lang = LANGS.test(body.lang) ? body.lang : '';
  return { signup: { email, tiers, organization, lang } };
}

/** Constant-time comparison for the admin token. */
export function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** CSV export: one row per address; fields that start with = + - @ are quoted against spreadsheet formulas. */
export function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['email', 'tiers', 'organization', 'lang', 'created_at', 'updated_at'];
  return [head.join(','), ...rows.map((r) => head.map((k) => cell(r[k])).join(','))].join('\n') + '\n';
}
