import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cli } from '../src/cli.js';
import { cardQrCodes } from '../src/tui/actions.js';
import { normalizeConfig } from '../src/config/schema.js';
import { sink } from './helpers.js';

const fakeSite = (status, body) => {
  const calls = [];
  const fetch = async (url) => (calls.push(url), new Response(JSON.stringify(body ?? {}), { status }));
  return { fetch, calls };
};

test('npx termcard <name> opens a card hosted on termcard.dev', async () => {
  const site = fakeSite(200, { handle: 'jane', config: { name: 'Jane Doe', title: 'Engineer' } });
  const io = { stdout: sink(), stderr: sink(), fetch: site.fetch };
  assert.equal(await cli(['jane', '--card'], io), 0);
  assert.deepEqual(site.calls, ['https://termcard.dev/api/pro/cards/jane']);
  assert.match(io.stdout.output, /J A N E[\s\S]*Engineer/);
});

test('hosted cards: unknown, paused, offline, invalid names', async () => {
  const run = async (argv, site) => {
    const io = { stdout: sink(), stderr: sink(), fetch: site?.fetch ?? (async () => { throw new Error('offline'); }) };
    return [await cli(argv, io), io.stderr.output];
  };
  const [code, err] = await run(['nobody'], fakeSite(404));
  assert.equal(code, 1);
  assert.match(err, /no card called "nobody" on termcard\.dev[\s\S]*npx nobody/);
  assert.match((await run(['jane'], fakeSite(410)))[1], /paused/);
  assert.match((await run(['jane']))[1], /Could not reach termcard\.dev/);
  assert.equal((await run(['Not_A_Name']))[0], 2, 'not a name: unknown command');
});

test('a hosted card\'s contact QR opens its termcard.dev page', () => {
  const config = normalizeConfig({ name: 'Jane Doe', email: 'jane@example.com' });
  const hosted = cardQrCodes(config, 'en', { contactUrl: 'https://termcard.dev/jane' })[0];
  const vcard = cardQrCodes(config, 'en')[0];
  assert.equal(hosted.kind, 'contact');
  assert.ok(hosted.code.modules.length < vcard.code.modules.length);
});

test('npx termcard <name> prints what termcard.dev verified, like curl does', async () => {
  const verified = { email: 'jane@example.com', domain: 'jane.dev', github: 'janedoe' };
  const site = fakeSite(200, { handle: 'jane', config: { name: 'Jane Doe' }, verified });
  const io = { stdout: sink(), stderr: sink(), fetch: site.fetch };
  assert.equal(await cli(['jane', '--card', '--no-color'], io), 0);
  assert.match(io.stdout.output, /✓ Verified by Termcard: email · jane\.dev · GitHub @janedoe/);
  const plain = { stdout: sink(), stderr: sink(), fetch: fakeSite(200, { config: { name: 'Jane Doe' } }).fetch };
  await cli(['jane', '--card'], plain);
  assert.doesNotMatch(plain.stdout.output, /Verified/, 'nothing verified, no line');
});

test('verified values from termcard.dev must look like what they are: escape sequences and odd text are dropped', async () => {
  const { pickVerified, verifiedNote } = await import('../src/hosted.js');
  const evil = { email: 'jane@example.com\x1b]52;c;ZXZpbA==\x07', domain: 'evil.com\x1b[2J', github: 'jane‮evil', npm: 'ok-name' };
  assert.deepEqual(pickVerified(evil), { npm: 'ok-name' });
  const good = { email: 'jane@example.com', domain: 'jane.dev', github: 'jane-doe', npm: 'jane' };
  assert.deepEqual(pickVerified(good), good);
  assert.doesNotMatch(verifiedNote(pickVerified(evil)), /[\x00-\x1f\x7f-\x9f‪-‮]/);
});

test('a hosted answer that is too large or not JSON is refused', async () => {
  const { fetchHostedCardData, HostedCardError } = await import('../src/hosted.js');
  const big = async () => new Response('x'.repeat(200 * 1024), { status: 200 });
  await assert.rejects(fetchHostedCardData('jane', big), HostedCardError);
  const html = async () => new Response('<html>', { status: 200 });
  await assert.rejects(fetchHostedCardData('jane', html), HostedCardError);
});

test('npx termcard acme/ali opens a colleague\'s card in a Termcard Team', async () => {
  const site = fakeSite(200, { handle: 'acme/ali', config: { name: 'Ali Kaya', title: 'Engineer', organization: 'Acme' } });
  const io = { stdout: sink(), stderr: sink(), fetch: site.fetch };
  assert.equal(await cli(['acme/ali', '--card'], io), 0);
  assert.deepEqual(site.calls, ['https://termcard.dev/api/pro/cards/acme/ali']);
  assert.match(io.stdout.output, /A L I[\s\S]*Engineer/);
});

test('MCP finds a team card by any of its forms', async () => {
  const { lookupCard } = await import('../src/mcp/cards.js');
  for (const form of ['acme/ali', 'termcard.dev/acme/ali', 'https://termcard.dev/acme/ali/', 'npx termcard acme/ali']) {
    const site = fakeSite(200, { handle: 'acme/ali', config: { name: 'Ali Kaya' } });
    const card = await lookupCard(form, site.fetch);
    assert.equal(card.config.name, 'Ali Kaya', form);
    assert.equal(site.calls[0].split('?')[0], 'https://termcard.dev/api/pro/cards/acme/ali', form);
  }
});

test('hosted extras: page, vCard, picture, team and people are kept only when they look right', async () => {
  const { pickExtras } = await import('../src/hosted.js');
  const good = pickExtras({
    page: 'https://termcard.dev/acme', vcard: 'https://termcard.dev/acme?vcf=1', picture: 'https://termcard.dev/api/pro/cards/acme/logo?v=1',
    team: { slug: 'acme', name: 'Acme Inc.' },
    people: [{ name: 'Ali Kaya', title: 'Engineer', card: 'acme/ali' }, { name: 'Bad\u001b[2J', card: 'acme/bad' }, { name: 'X', card: 'elsewhere' }],
  }, 'acme');
  assert.deepEqual(good, {
    page: 'https://termcard.dev/acme', vcard: 'https://termcard.dev/acme?vcf=1', picture: 'https://termcard.dev/api/pro/cards/acme/logo?v=1',
    team: { slug: 'acme', name: 'Acme Inc.' },
    people: [{ name: 'Ali Kaya', title: 'Engineer', card: 'npx termcard acme/ali', page: 'https://termcard.dev/acme/ali' }],
  });
  assert.deepEqual(pickExtras({ page: 'https://evil.example/acme', picture: 'javascript:alert(1)', team: { slug: 'x', name: 'y' } }, 'acme'), {});
});

test('a renamed hosted card is followed once', async () => {
  const { fetchHostedCardData } = await import('../src/hosted.js');
  const calls = [];
  const fetch = async (url) => {
    calls.push(url);
    if (url.includes('/cards/old-name')) return new Response(JSON.stringify({ error: 'renamed', movedTo: 'new-name' }), { status: 404 });
    return new Response(JSON.stringify({ config: { name: 'Jane' } }), { status: 200 });
  };
  const data = await fetchHostedCardData('old-name', fetch);
  assert.deepEqual([data.handle, data.movedFrom, data.config.name], ['new-name', 'old-name', 'Jane']);
  assert.equal(calls.length, 2);
});

test('search_cards: every word must match; npm and hosted cards; owners who opted out of AI are skipped', async () => {
  const { searchCards } = await import('../src/mcp/cards.js');
  const wall = { cards: [
    { kind: 'npm', name: 'jane', config: { name: 'Jane Doe', title: 'Rust engineer', location: { en: 'Berlin' } } },
    { kind: 'pro', name: 'acme', config: { name: 'Acme', type: 'organization', description: 'Rust tooling in Berlin' } },
    { kind: 'pro', name: 'quiet', config: { name: 'Quiet', title: 'Rust', location: 'Berlin', mcp: false } },
    { kind: 'npm', name: 'bob', config: { name: 'Bob', title: 'Designer', location: 'Istanbul' } },
  ] };
  const fetch = async () => new Response(JSON.stringify(wall));
  const found = await searchCards('rust berlin', { fetch });
  assert.deepEqual(found.map((c) => c.card), ['npx jane', 'npx termcard acme']);
  assert.equal(found[1].page, 'https://termcard.dev/acme');
  assert.deepEqual(await searchCards('designer berlin', { fetch }), []);
  await assert.rejects(searchCards('  ', { fetch }), /Say what to look for/);
});

test('MCP get_card shows the extras, and hosted cards are re-read after a minute', async () => {
  const { createCardSource } = await import('../src/mcp/cards.js');
  let clock = 0;
  let calls = 0;
  const fetch = async () => (calls++, new Response(JSON.stringify({ config: { name: 'Acme', type: 'organization' }, page: 'https://termcard.dev/acme', team: { slug: 'acme', name: 'Acme' }, people: [{ name: 'Ali', card: 'acme/ali' }] })));
  const source = createCardSource({ fetch, now: () => clock });
  const card = await source('termcard.dev/acme');
  assert.deepEqual([card.page, card.team.name, card.people[0].card], ['https://termcard.dev/acme', 'Acme', 'npx termcard acme/ali']);
  await source('termcard.dev/acme');
  assert.equal(calls, 1);
  clock += 61 * 1000;
  await source('termcard.dev/acme');
  assert.equal(calls, 2, 'a hosted card is read again after a minute');
});
