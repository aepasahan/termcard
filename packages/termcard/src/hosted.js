/**
 * Cards hosted on termcard.dev (Termcard Pro): `npx termcard <name>` downloads the card's config from
 * termcard.dev and runs it like any other card. Only the name is sent.
 */

import { normalizeConfig } from './config/schema.js';

export const HOSTED_SITE = 'https://termcard.dev';
/** A Pro card's name: 3 to 32 lowercase letters, digits and dashes. */
export const HOSTED_NAME = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

export class HostedCardError extends Error {}

export async function fetchHostedCard(name, fetchImpl = globalThis.fetch) {
  let res;
  try {
    res = await fetchImpl(`${HOSTED_SITE}/api/pro/cards/${name}`, { headers: { accept: 'application/json', 'user-agent': 'termcard-cli' } });
  } catch {
    throw new HostedCardError(`Could not reach termcard.dev to open ${name}. Check your connection and try again.`);
  }
  if (res.status === 404) throw new HostedCardError(`There is no card called "${name}" on termcard.dev.\nLooking for a card on npm? Run: npx ${name}`);
  if (res.status === 410) throw new HostedCardError(`The card "${name}" is paused.`);
  if (!res.ok) throw new HostedCardError(`termcard.dev could not open ${name} right now (${res.status}). Please try again.`);
  const data = await res.json();
  return normalizeConfig(data.config);
}
