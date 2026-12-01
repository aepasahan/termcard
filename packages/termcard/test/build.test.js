import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCard, UnsafeOutputError } from '../src/index.js';
import { make } from './helpers.js';

test('build writes every format per language plus web page and integrations', (t) => {
  const outDir = mkdtempSync(join(tmpdir(), 'termcard-test-'));
  t.after(() => rmSync(outDir, { recursive: true, force: true }));

  const files = buildCard(make({ tagline: '</script><script>alert(1)</script>' }), { outDir, packageName: 'jane' });
  for (const name of ['card.en.ansi', 'card.tr.txt', 'contact.tr.vcf', 'index.html', 'integrations/cloudflare-worker.js']) {
    assert.ok(files.includes(name), name);
  }

  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  assert.equal((html.match(/<script>/g) ?? []).length, 1, 'user content must not open a script tag');
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /npx jane/);

  const worker = readFileSync(join(outDir, 'integrations/cloudflare-worker.js'), 'utf8');
  assert.match(worker, /cdn\.jsdelivr\.net\/npm\/jane@latest\/dist/);
});

test('build never empties a folder it did not create', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'termcard-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'card.config.json'), '{}');
  assert.throws(() => buildCard(make(), { outDir: dir }), UnsafeOutputError);
  assert.ok(existsSync(join(dir, 'card.config.json')));

  const out = join(dir, 'dist');
  buildCard(make(), { outDir: out });
  writeFileSync(join(out, 'stale.txt'), 'old');
  buildCard(make(), { outDir: out }); // a previous build may be replaced
  assert.ok(!existsSync(join(out, 'stale.txt')));
});

test('the web page lists sections with escaped text and safe links', async () => {
  const { renderWebPage } = await import('../src/build/web.js');
  const { normalizeConfig } = await import('../src/index.js');
  const html = renderWebPage(normalizeConfig({ name: 'Acme', sections: [{ title: '<Products>', items: [{ label: 'Cloud <b>', url: 'https://acme.example/"x' }] }] }), { command: 'npx acme' });
  assert.ok(html.includes('&lt;Products&gt;'));
  assert.ok(html.includes('Cloud &lt;b&gt;'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(!html.includes('<b>'));
});

test("an organization's web page, which has no menu, shows what the card leaves to the menu", async () => {
  const { renderWebPage } = await import('../src/build/web.js');
  const org = make({ type: 'organization', name: 'Acme', address: 'Main St 1, Berlin', hours: 'Mon–Fri 9–18' });
  const html = renderWebPage(org, { command: 'npx acme' });
  for (const text of ['Main St 1, Berlin', 'Mon–Fri 9–18', 'github.com/jane', 'Berlin · Germany']) assert.ok(html.includes(text), text);
  // Fields the owner chose are respected.
  const chosen = renderWebPage(make({ type: 'organization', name: 'Acme', hours: 'Mon–Fri 9–18', card: { fields: ['email'] } }), { command: 'npx acme' });
  assert.ok(!chosen.includes('Mon–Fri 9–18'));
});
