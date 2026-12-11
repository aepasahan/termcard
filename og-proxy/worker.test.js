// node --test og-proxy/worker.test.js — og.termcard.dev: strict input, a normalised cache key, a checked fallback.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

function run(url, upstream) {
  const calls = [];
  const store = new Map();
  globalThis.caches = { default: { match: async (r) => store.get(r.url) ?? null, put: async (r, res) => { store.set(r.url, res); } } };
  globalThis.fetch = async (u) => { calls.push(String(u)); return upstream(String(u)); };
  const waits = [];
  return { calls, store, res: worker.fetch(new Request(url), {}, { waitUntil: (p) => waits.push(p) }).then(async (r) => { await Promise.all(waits); return r; }) };
}
const png = () => new Response(new Uint8Array([137, 80, 78, 71]), { status: 200, headers: { 'content-type': 'image/png' } });

test('made-up parameters are dropped from the cache key and the upstream request', async () => {
  const { calls, store, res } = run('https://og.termcard.dev/jane.png?v=17&lang=tr&x=1&bust=abc', png);
  assert.equal((await res).status, 200);
  assert.equal(calls[0], 'https://termcard.dev/api/og?handle=jane&v=17&lang=tr');
  assert.deepEqual([...store.keys()], ['https://og.termcard.dev/jane.png?v=17&lang=tr']);
});

test('a bad version or language is ignored; a bad escape is a 404, not a crash', async () => {
  const { calls, res } = run('https://og.termcard.dev/jane.png?v=%3Cscript%3E&lang=../../x', png);
  await res;
  assert.equal(calls[0], 'https://termcard.dev/api/og?handle=jane&v=1');
  assert.equal((await run('https://og.termcard.dev/%E0%A4%A.png', png).res).status, 404);
});

test('a fallback that is not an image is not served or cached', async () => {
  const { store, res } = run('https://og.termcard.dev/nobody.png', () => new Response('<html>error</html>', { status: 500, headers: { 'content-type': 'text/html' } }));
  assert.equal((await res).status, 502);
  assert.equal(store.size, 0);
});

test('a colleague card in a team: /acme/ali.png asks for handle=acme/ali', async () => {
  const { calls, res } = run('https://og.termcard.dev/acme/ali.square.png?v=3', png);
  assert.equal((await res).status, 200);
  assert.equal(calls[0], 'https://termcard.dev/api/og?handle=acme%2Fali&size=square&v=3');
});
