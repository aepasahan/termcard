/**
 * Cards hosted on termcard.dev (Termcard Pro): `npx termcard <name>` downloads the card's config from
 * termcard.dev and runs it like any other card. Only the name is sent.
 */

import { normalizeConfig } from './config/schema.js';
import { sanitize } from './text.js';
import { isEmail } from './config/checker.js';

/** The largest answer accepted from termcard.dev (a card config is at most 64 KB). */
const MAX_RESPONSE = 128 * 1024;

export const HOSTED_SITE = 'https://termcard.dev';
/**
 * A card hosted on termcard.dev: a Pro card's name (3 to 32 lowercase letters, digits and dashes), or a
 * colleague's card in a Termcard Team, "<team>/<name>" (acme/ali).
 */
export const HOSTED_NAME = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])(?:\/[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9]))?$/;

export class HostedCardError extends Error {}

export async function fetchHostedCard(name, fetchImpl = globalThis.fetch) {
  return (await fetchHostedCardData(name, fetchImpl)).config;
}

/**
 * The hosted card and what termcard.dev verified about it: { config, verified }. `verified` lists the
 * details Termcard checked belong to the card's owner ({ email?, domain?, github?, npm? }).
 */
export async function fetchHostedCardData(name, fetchImpl = globalThis.fetch, { via } = {}) {
  let res;
  try {
    // `via` tells the owner's statistics where the open came from (an AI assistant, through MCP); nothing else is sent.
    res = await fetchImpl(`${HOSTED_SITE}/api/pro/cards/${name}${via ? `?via=${via}` : ''}`, { headers: { accept: 'application/json', 'user-agent': 'termcard-cli' }, signal: AbortSignal.timeout(10000) });
  } catch {
    throw new HostedCardError(`Could not reach termcard.dev to open ${name}. Check your connection and try again.`);
  }
  if (res.status === 404) throw new HostedCardError(`There is no card called "${name}" on termcard.dev.\nLooking for a card on npm? Run: npx ${name}`);
  if (res.status === 410) throw new HostedCardError(`The card "${name}" is paused.`);
  if (!res.ok) throw new HostedCardError(`termcard.dev could not open ${name} right now (${res.status}). Please try again.`);
  const raw = await res.text().catch(() => '');
  if (raw.length > MAX_RESPONSE) throw new HostedCardError(`The card "${name}" is larger than a card can be.`);
  let data;
  try { data = JSON.parse(raw); } catch { throw new HostedCardError(`termcard.dev sent an answer for ${name} that isn't a card. Please try again.`); }
  const verified = data.verified && typeof data.verified === 'object' ? pickVerified(data.verified) : {};
  return { config: normalizeConfig(data.config), verified };
}

/** "Verified by Termcard: email · acme.com · GitHub @jane", or '' — the same line termcard.dev prints for curl. */
export function verifiedNote(verified = {}) {
  const parts = [verified.email && 'email', verified.domain, verified.github && `GitHub @${verified.github}`, verified.npm && `npm ~${verified.npm}`].filter(Boolean);
  return parts.length ? `Verified by Termcard: ${parts.join(' · ')}` : '';
}

// What termcard.dev verified is shown as is in the terminal and to AI assistants, so each value must be
// exactly what its kind looks like: anything else (control characters, long text) is dropped.
const VERIFIED_SHAPE = {
  email: (v) => isEmail(v),
  domain: (v) => v.length <= 253 && /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(v),
  github: (v) => /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(v),
  npm: (v) => /^[a-z0-9][a-z0-9._~-]{0,213}$/i.test(v),
};
export const pickVerified = (v) => Object.fromEntries(Object.entries(VERIFIED_SHAPE)
  .filter(([k, ok]) => typeof v[k] === 'string' && sanitize(v[k]) === v[k] && ok(v[k]))
  .map(([k]) => [k, v[k]]));
