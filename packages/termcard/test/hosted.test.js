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
