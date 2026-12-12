// Termcard Kit: declarative layouts, template packages, the kit object and `termcard preview --template`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ConfigError, layoutCard, toPlain, kit, registerTemplate, loadTemplate, normalizeConfig, buildJsonSchema } from '../src/index.js';
import { unregisterTemplate, registeredTemplate } from '../src/kit/registry.js';
import { builtInLayout } from '../src/render/card.js';
import { cli } from '../src/cli.js';
import { make, base, sink } from './helpers.js';

const NEON = fileURLToPath(new URL('../../../examples/templates/termcard-template-neon', import.meta.url));
const FULL = fileURLToPath(new URL('../../../examples/full.json', import.meta.url));
const plain = (config, lang = 'en', options) => toPlain(layoutCard(config, lang, options));

test('declarative layout: sections, columns side by side, stacked on a narrow terminal', () => {
  const config = make({ card: { width: 72 }, layout: [{ columns: [['name', 'role'], ['contacts']], gap: 4 }, 'description', 'location'] });
  const wide = plain(config);
  assert.match(wide, /J A N E\s+⌂|J A N E.*jane\.dev/s);
  const row = wide.split('\n').find((l) => l.includes('Designer'));
  assert.ok(row.includes('jane@example.com') || wide.split('\n').some((l) => /J A N E/.test(l) && /jane\.dev/.test(l)), 'name and contacts share lines');
  const narrow = plain(config, 'en', { columns: 40 });
  assert.ok(!narrow.split('\n').some((l) => /J A N E/.test(l) && /jane\.dev/.test(l)), 'stacked when the terminal is narrow');
  assert.match(plain(config, 'tr'), /Tasarımcı/);
});

test('declarative layout: only known blocks, at most 3 columns and 12 sections', () => {
  assert.throws(() => make({ layout: ['name', 'photo'] }), (e) => e instanceof ConfigError && /unknown block "photo"/.test(e.message));
  assert.throws(() => make({ layout: [{ columns: [['name'], ['role'], ['status'], ['contacts']] }] }), /2 to 3 columns/);
  assert.throws(() => make({ layout: Array(13).fill('name') }), /at most 12 sections/);
  assert.throws(() => make({ layout: [] }), /non-empty/);
  assert.throws(() => make({ layout: [{ columns: [['name'], ['role']], gap: 20 }] }), ConfigError);
});

test('a layout is ignored without the card ("card": false shows the header)', () => {
  const config = make({ card: false, layout: ['name'] });
  assert.doesNotThrow(() => layoutCard(config, 'en'));
});

test('template packages: accepted by name, drawn when registered, built-in otherwise', () => {
  const config = make({ template: 'termcard-template-test' });
  assert.equal(config.template, 'termcard-template-test');
  assert.equal(plain(config), toPlain(builtInLayout(config, 'en')), 'not registered: the built-in look');
  registerTemplate('termcard-template-test', { api: 1, render: (c, { kit: k }) => [[k.seg(`custom ${c.name}`, 'name')]] });
  try {
    assert.equal(plain(config), 'custom Jane Doe');
  } finally {
    unregisterTemplate('termcard-template-test');
  }
  assert.throws(() => make({ template: 'neon' }), ConfigError, 'a bare name is not a package');
  assert.throws(() => registerTemplate('neon', { render() {} }), TypeError);
  assert.throws(() => registerTemplate('termcard-template-x', { api: 2, render() {} }), /template API 2/);
});

test('a template that throws or returns nonsense never hides the card', () => {
  const config = make({ template: 'termcard-template-broken' });
  for (const render of [() => { throw new Error('boom'); }, () => 'not lines']) {
    registerTemplate('termcard-template-broken', { render });
    assert.equal(plain(config), toPlain(builtInLayout(config, 'en')));
  }
  unregisterTemplate('termcard-template-broken');
});

test('loadTemplate: the example package from a path, by its package name', async () => {
  const name = await loadTemplate(NEON);
  assert.equal(name, 'termcard-template-neon');
  assert.ok(registeredTemplate(name));
  const out = plain(normalizeConfig({ ...base, template: name }));
  assert.match(out, /╔/);
  assert.match(out, /━━━/);
  unregisterTemplate(name);
  let reason;
  assert.equal(await loadTemplate('termcard-template-does-not-exist', process.cwd(), { onError: (e) => { reason = e; } }), null);
  assert.ok(reason);
});

test('termcard preview --template draws a card with a template package', async () => {
  const io = { stdout: sink(), stderr: sink(), stdin: { isTTY: false }, env: {} };
  const code = await cli(['preview', FULL, '--card', '--no-color', '--template', NEON], io);
  assert.equal(code, 0, io.stderr.output);
  assert.match(io.stdout.output, /╔/);
  unregisterTemplate('termcard-template-neon');
  const bad = { stdout: sink(), stderr: sink(), stdin: { isTTY: false }, env: {} };
  assert.equal(await cli(['preview', FULL, '--template', './nope'], bad), 1);
  assert.match(bad.stderr.output, /Could not load the template/);
});

test('the kit object: blocks, layout helpers and painters', () => {
  const config = make();
  const ctx = kit.context(config, 'en');
  const lines = kit.frameCard(kit.stack([kit.blocks.name(config, config.card, 'en'), kit.blocks.contacts(config, config.card, ctx)]), config.card);
  const out = kit.paint.plain(lines);
  assert.match(out, /J A N E/);
  assert.match(out, /jane@example\.com/);
  assert.equal(kit.width('漢字'), 4);
  assert.ok(kit.blocks.qr('https://jane.dev').length > 5);
  assert.ok(Object.isFrozen(kit));
});

test('the JSON Schema knows layouts and template packages', () => {
  const schema = buildJsonSchema();
  assert.ok(schema.properties.layout);
  assert.ok(schema.properties.template.anyOf.some((s) => s.pattern && new RegExp(s.pattern).test('termcard-template-neon')));
});

test('a card made with a template package lists it in its dependencies', async () => {
  const { createProject } = await import('../src/project/scaffold.js');
  const { mkdtempSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const dir = join(mkdtempSync(join(tmpdir(), 'tc-kit-')), 'card');
  createProject({ dir, packageName: 'jane-card', config: { ...base, template: 'termcard-template-neon' } });
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies['termcard-template-neon'], 'latest');
});
