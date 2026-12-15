/**
 * Where the MCP server gets cards from:
 * - the card it was started with (`npx <card> --mcp`), read locally, no network;
 * - any other termcard card on npm, looked up by package name;
 * - cards hosted on termcard.dev (Termcard Pro), as "termcard.dev/<name>" or "npx termcard <name>",
 *   or by plain name when npm has no card under it.
 *
 * Remote cards come only from the npm registry: the published tarball is downloaded, checked
 * against npm's integrity hash, and card.config.json is read from it. They are untrusted input:
 * the package must depend on termcard, sizes are limited, and the config goes through the same
 * validation and sanitizing as every card.
 */

import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { normalizeConfig, ConfigError } from '../config/schema.js';
import { ToolError } from './protocol.js';
import { fetchHostedCardData, HostedCardError, HOSTED_NAME } from '../hosted.js';
import { sanitize } from '../text.js';

const REGISTRY = 'https://registry.npmjs.org';
const MAX_BYTES = 64 * 1024; // card.config.json and registry metadata
const MAX_TARBALL = 1024 * 1024; // a card package is a few kilobytes
const TIMEOUT_MS = 8000;
const PACKAGE_NAME = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

async function download(fetchImpl, url, limit) {
  let res;
  try {
    res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new ToolError('Could not reach npm. Check the internet connection and try again.');
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new ToolError(`npm responded with ${res.status}. Try again later.`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > limit) throw new ToolError('The response from npm was unexpectedly large.');
  return bytes;
}

/** Reads one file from a .tgz (ustar) archive. */
export function readFromTarball(gzipped, wanted) {
  const tar = gunzipSync(gzipped, { maxOutputLength: MAX_TARBALL * 4 });
  for (let offset = 0; offset + 512 <= tar.length; ) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (start, length) => header.subarray(start, start + length).toString('utf8').replace(/\0.*$/s, '');
    const name = [field(345, 155), field(0, 100)].filter(Boolean).join('/');
    const size = parseInt(field(124, 12).trim() || '0', 8);
    const body = offset + 512;
    if (name === wanted && (header[156] === 0 || header[156] === 48)) return tar.subarray(body, body + size);
    offset = body + Math.ceil(size / 512) * 512;
  }
  return null;
}

/** Verifies a download against npm's Subresource Integrity string (e.g. "sha512-…"). */
function verifyIntegrity(bytes, integrity) {
  const [algorithm, expected] = String(integrity ?? '').split('-');
  if (!['sha512', 'sha384', 'sha256'].includes(algorithm) || !expected) return false;
  return createHash(algorithm).update(bytes).digest('base64') === expected;
}

/** Loads and validates a published card. Returns { config, packageName, version }. */
export async function fetchCard(packageName, fetchImpl = globalThis.fetch) {
  if (typeof packageName !== 'string' || packageName.length > 214 || !PACKAGE_NAME.test(packageName)) {
    throw new ToolError(`"${String(packageName).slice(0, 80)}" is not a valid npm package name.`);
  }
  const meta = await download(fetchImpl, `${REGISTRY}/${packageName.replace('/', '%2f')}/latest`, MAX_BYTES * 4);
  if (meta === null) throw new ToolError(`There is no npm package called "${packageName}".`);
  const pkg = JSON.parse(meta.toString('utf8'));
  if (!pkg.dependencies?.termcard) throw new ToolError(`"${packageName}" is not a Termcard business card.`);
  // Owners remove cards with `termcard remove`; when npm keeps the package, it is deprecated.
  if (pkg.deprecated) throw new ToolError(`The card "${packageName}" is no longer available: its owner has removed or retired it.`);

  const tarballUrl = pkg.dist?.tarball;
  if (typeof tarballUrl !== 'string' || !tarballUrl.startsWith(`${REGISTRY}/`)) {
    throw new ToolError(`"${packageName}" has no downloadable package on npm.`);
  }
  const tarball = await download(fetchImpl, tarballUrl, MAX_TARBALL);
  if (!tarball || !verifyIntegrity(tarball, pkg.dist.integrity)) {
    throw new ToolError(`The package "${packageName}" could not be verified.`);
  }
  const source = readFromTarball(tarball, 'package/card.config.json');
  if (!source || source.length > MAX_BYTES) {
    throw new ToolError(`"${packageName}" does not include a readable card.config.json.`);
  }
  try {
    return { config: normalizeConfig(JSON.parse(source.toString('utf8'))), packageName, version: pkg.version };
  } catch (error) {
    if (error instanceof ConfigError || error instanceof SyntaxError) {
      throw new ToolError(`The card "${packageName}" has an invalid configuration.`);
    }
    throw error;
  }
}

/** A card hosted on termcard.dev. Returns { config, packageName, command, hosted, verified }. */
export async function fetchHosted(name, fetchImpl = globalThis.fetch, { client } = {}) {
  try {
    const { config, verified, handle = name, movedFrom, page, vcard, picture, team, people } = await fetchHostedCardData(name, fetchImpl, { via: 'mcp', client });
    return { config, packageName: handle, command: `npx termcard ${handle}`, hosted: true, verified, movedFrom, page, vcard, picture, team, people };
  } catch (error) {
    if (error instanceof HostedCardError) throw new ToolError(error.message.split('\n')[0]);
    if (error instanceof ConfigError) throw new ToolError(`The card "${name}" has an invalid configuration.`);
    throw error;
  }
}

/**
 * Searches the Termcard card wall (termcard.dev/wall): the cards their owners chose to list publicly.
 * Every word of the query must appear in the card's name, title, tagline, organization, location or
 * description. Returns up to `limit` matches, each with how to open it.
 */
export async function searchCards(query, { fetch: fetchImpl = globalThis.fetch, limit = 10 } = {}) {
  const words = String(query ?? '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (!words.length) throw new ToolError('Say what to look for: a skill, a role, a place or a name.');
  let res;
  try {
    res = await fetchImpl('https://termcard.dev/api/wall', { headers: { accept: 'application/json', 'user-agent': 'termcard-mcp' }, signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ToolError('Could not reach termcard.dev to search the card wall. Try again in a minute.');
  }
  if (!res.ok) throw new ToolError(`termcard.dev could not search the card wall right now (${res.status}).`);
  const raw = await res.text();
  if (raw.length > 2 * 1024 * 1024) throw new ToolError('The card wall answer was too large.');
  let cards;
  try { cards = JSON.parse(raw).cards; } catch { throw new ToolError('The card wall answer could not be read.'); }
  if (!Array.isArray(cards)) return [];
  const text = (v) => (v == null ? '' : typeof v === 'string' ? v : typeof v === 'object' ? Object.values(v).filter((x) => typeof x === 'string').join(' ') : '');
  const out = [];
  for (const entry of cards) {
    const c = entry?.config;
    if (!c || typeof c !== 'object' || c.mcp === false) continue;
    const hay = [c.name, c.title, c.tagline, c.organization, c.location, c.address, c.description, c.status].map(text).join(' ').toLowerCase();
    if (!words.every((w) => hay.includes(w))) continue;
    const name = String(entry.name ?? '');
    const hosted = entry.kind === 'pro';
    if (hosted ? !HOSTED_NAME.test(name) : !/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(name)) continue;
    out.push({
      name: sanitize(String(c.name ?? '')).slice(0, 80),
      title: sanitize(text(c.title)).slice(0, 120) || undefined,
      organization: sanitize(text(c.organization)).slice(0, 80) || undefined,
      location: sanitize(text(c.location)).slice(0, 80) || undefined,
      card: hosted ? `npx termcard ${name}` : `npx ${name}`,
      page: hosted ? `https://termcard.dev/${name}` : `https://termcard.dev/c/${name}`,
    });
    if (out.length >= limit) break;
  }
  return out;
}

const HOSTED_FORM = /^(?:https?:\/\/)?(?:www\.)?termcard\.dev\/([a-z0-9-]+(?:\/[a-z0-9-]+)?)\/?$|^(?:npx\s+)?termcard\s+([a-z0-9-]+(?:\/[a-z0-9-]+)?)$/;
const NOT_ON_NPM = /^There is no npm package called|is not a Termcard business card/;

/** Finds a card by what the user typed: a hosted form, an npm name, or a hosted name npm doesn't have. */
export async function lookupCard(wanted, fetchImpl = globalThis.fetch, { client } = {}) {
  const hosted = wanted.match(HOSTED_FORM);
  if (hosted) return fetchHosted(hosted[1] ?? hosted[2], fetchImpl, { client });
  // "acme/ali" is a colleague's card in a Termcard Team (npm names with a slash start with @).
  if (wanted.includes('/') && !wanted.startsWith('@') && HOSTED_NAME.test(wanted)) return fetchHosted(wanted, fetchImpl, { client });
  try {
    return await fetchCard(wanted, fetchImpl);
  } catch (error) {
    if (!(error instanceof ToolError) || !NOT_ON_NPM.test(error.message) || !HOSTED_NAME.test(wanted)) throw error;
    try {
      return await fetchHosted(wanted, fetchImpl, { client });
    } catch (hostedError) {
      if (/no card called/.test(hostedError.message)) throw new ToolError(`${error.message} There is no card called "${wanted}" on termcard.dev either.`);
      throw hostedError;
    }
  }
}

/**
 * @param {{ pinned?: { config, packageName }, fetch?: typeof fetch }} options
 * @returns {(name?: string) => Promise<{ config, packageName, command? }>}
 */
// Looked-up cards are kept briefly, so updates to a card show up and memory stays bounded
// on a long-running (remote) server.
const CACHE_TTL_MS = 10 * 60 * 1000;
// Hosted cards change, pause or close (a colleague leaves a team) from one moment to the next: a minute.
const HOSTED_TTL_MS = 60 * 1000;
const CACHE_MAX = 200;

export function createCardSource({ pinned, fetch: fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  const cache = new Map(); // name → { card: Promise, expires }
  // A cached hosted card is not read again for a minute, so those repeat reads are not counted.
  const cached = (wanted, client) => {
    const entry = cache.get(wanted);
    if (entry && entry.expires > now()) return entry.card;
    cache.delete(wanted);
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value); // oldest first
    const card = lookupCard(wanted, fetchImpl, { client }).catch((e) => (cache.delete(wanted), Promise.reject(e)));
    const entry2 = { card, expires: now() + CACHE_TTL_MS };
    cache.set(wanted, entry2);
    card.then((c) => { if (c?.hosted) entry2.expires = now() + HOSTED_TTL_MS; }, () => {});
    return card;
  };
  return async (name, { client } = {}) => {
    const wanted = typeof name === 'string' ? name.trim().toLowerCase().replace(/^npx\s+/, '') : '';
    let card;
    if (!wanted || wanted === pinned?.packageName) {
      if (!pinned) throw new ToolError('Please provide the card\'s npm package name, e.g. "aepasahan" for `npx aepasahan`.');
      card = pinned;
    } else {
      card = await cached(wanted, client);
    }
    if (card.config.mcp === false) {
      throw new ToolError(`The owner of "${card.packageName}" has chosen not to share this card with AI assistants. It can still be opened in a terminal: ${card.command ?? `npx ${card.packageName}`}`);
    }
    return card;
  };
}
