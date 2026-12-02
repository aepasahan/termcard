import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMenu } from '../src/tui/actions.js';
import { createTranslator } from '../src/i18n/index.js';
import { openExternal } from '../src/system.js';
import { make } from './helpers.js';
import { normalizeConfig } from '../src/index.js';

const fakeSystem = ({ open = true, copy = true } = {}) => {
  const calls = [];
  return {
    calls,
    openExternal: async (target) => (calls.push(['open', target]), open),
    copyToClipboard: async (text) => (calls.push(['copy', text]), copy),
    writeTempFile: (name, content) => (calls.push(['write', name, content.slice(0, 11)]), `/tmp/x/${name}`),
  };
};

const menu = (config, sys, lang = 'en') => buildMenu(config, lang, createTranslator(lang, config.strings), sys);

test("a person's default menu: QR codes, profiles, and nothing the card already shows", () => {
  const labels = menu(make({ email: undefined, website: undefined }), fakeSystem()).map((e) => e.label);
  assert.deepEqual(labels, ['Save contact', 'Show QR code', 'View GitHub profile', 'View LinkedIn profile', 'Language', 'Exit']);
  const ids = menu(make(), fakeSystem()).map((e) => e.id);
  assert.ok(!ids.includes('website') && !ids.includes('copy-email'), 'the card shows them as links');
  // From three profiles they move behind one entry; "inline" keeps them apart.
  const three = { links: ['https://github.com/a', 'https://x.com/a', 'https://www.linkedin.com/in/a'] };
  assert.ok(menu(make(three), fakeSystem()).some((e) => e.id === 'links'));
  assert.ok(!menu(make({ ...three, menu: { links: 'inline' } }), fakeSystem()).some((e) => e.id === 'links'));
  // The old menu is one list away.
  const old = menu(make({ menu: { items: ['contact', 'save', 'website', 'links', 'copy-email', 'exit'] } }), fakeSystem()).map((e) => e.id);
  assert.deepEqual(old, ['contact', 'save', 'website', 'link:github', 'link:linkedin', 'copy-email', 'exit']);
});

test('language entry only appears with more than one language', () => {
  const ids = menu(make({ language: { available: ['en'] } }), fakeSystem()).map((e) => e.id);
  assert.ok(!ids.includes('language'));
});

test('contact opens a localized mailto draft', async () => {
  const sys = fakeSystem();
  const entry = menu(make(), sys, 'tr').find((e) => e.id === 'contact');
  assert.deepEqual(await entry.run(), { ok: true, status: 'E-posta taslağı açıldı.' });
  assert.deepEqual(sys.calls, [['open', 'mailto:jane@example.com?subject=Merhaba']]);
});

test('save writes a vCard and opens it; failures report the path', async () => {
  const sys = fakeSystem({ open: false });
  const result = await menu(make(), sys).find((e) => e.id === 'save').run();
  assert.equal(sys.calls[0][0], 'write');
  assert.equal(sys.calls[0][1], 'jane-doe.vcf');
  assert.equal(result.ok, false);
  assert.match(result.status, /jane-doe\.vcf/);
});

test('custom menu items and explicit link items', async () => {
  const sys = fakeSystem();
  const entries = menu(make({ menu: { items: [{ label: { en: 'Book a call', tr: 'Görüşme planla' }, url: 'https://cal.com/jane' }, 'link:github'] } }), sys);
  assert.deepEqual(entries.map((e) => e.label), ['Book a call', 'View GitHub profile']);
  await entries[0].run();
  assert.deepEqual(sys.calls, [['open', 'https://cal.com/jane']]);
});

test('vCard file name is transliterated', async () => {
  const sys = fakeSystem();
  await menu(make({ name: 'Ahmet Erkan Paşahan' }), sys).find((e) => e.id === 'save').run();
  assert.equal(sys.calls[0][1], 'ahmet-erkan-pasahan.vcf');
});

test('openExternal refuses anything that is not a web/mail/tel URL or absolute path', async () => {
  assert.equal(await openExternal('--version'), false);
  assert.equal(await openExternal('javascript:alert(1)'), false);
  assert.equal(await openExternal('relative/file.vcf'), false);
});

test('sections become menu entries that open their list', async () => {
  const { normalizeConfig } = await import('../src/index.js');
  const config = normalizeConfig({
    name: 'Acme', type: 'organization', email: 'hi@acme.example',
    sections: [
      { title: { en: 'Products', tr: 'Ürünler' }, items: [{ label: 'Cloud', description: 'Hosting', url: 'https://acme.example/cloud' }, 'Consulting'] },
      { title: 'Open roles', icon: '★', items: ['Designer'] },
    ],
  });
  const entries = buildMenu(config, 'tr', createTranslator('tr'));
  const products = entries.find((e) => e.id === 'section:0');
  assert.equal(products.label, 'Ürünler');
  assert.equal(entries.find((e) => e.id === 'section:1').icon, '★');
  const { view } = await products.run();
  assert.equal(view.kind, 'list');
  assert.deepEqual(view.items.map((i) => [i.label, i.hint, typeof i.run]), [['Cloud', 'Hosting', 'function'], ['Consulting', '', 'undefined']]);
  // Organizations lead with contact, save, the QR code, website and their sections.
  assert.deepEqual(entries.map((e) => e.id).slice(0, 5), ['contact', 'save', 'qr', 'section:0', 'section:1']);
});

test('sections are validated, limited and sanitized', async () => {
  const { normalizeConfig } = await import('../src/index.js');
  const bad = (sections) => () => normalizeConfig({ name: 'X', sections });
  assert.throws(bad(Array(7).fill({ title: 'A', items: ['x'] })), /sections: must have at most 6 entries/);
  assert.throws(bad([{ title: 'A', items: Array(13).fill('x') }]), /sections\[0\]\.items: must have at most 12 entries/);
  assert.throws(bad([{ title: 'A', items: [] }]), /must list at least one entry/);
  assert.throws(bad([{ items: ['x'] }]), /sections\[0\]\.title: is required/);
  assert.throws(bad([{ title: 'A', items: [{ label: 'x', url: 'javascript:alert(1)' }] }]), /must start with https:\/\/ or http:\/\//);
  assert.equal(normalizeConfig({ name: 'X', sections: [{ title: 'A\u001b[2J', items: ['b‮'] }] }).sections[0].title, 'A[2J');
  assert.deepEqual(normalizeConfig({ name: 'X' }).sections, []);
});

test('organizations group their profiles and show the address in its own view', async () => {
  const sys = fakeSystem();
  const config = make({ type: 'organization', address: 'Main St 1, Berlin', links: ['https://github.com/acme', 'https://x.com/acme'] });
  const entries = menu(config, sys);
  assert.ok(!entries.some((e) => e.id.startsWith('link:')), 'no entry per profile');
  const links = entries.find((e) => e.id === 'links');
  assert.equal(links.hint, 'GitHub · X');
  const list = (await links.run()).view;
  assert.deepEqual(list.items.map((i) => i.label), ['GitHub', 'X']);
  await list.items[1].run();
  assert.deepEqual(sys.calls.at(-1), ['open', 'https://x.com/acme']);

  const address = (await entries.find((e) => e.id === 'address').run()).view;
  assert.deepEqual(address.text, ['Main St 1, Berlin']);
  await address.items[0].run();
  assert.deepEqual(sys.calls.at(-1), ['open', 'https://www.google.com/maps/search/?api=1&query=Main%20St%201%2C%20Berlin']);
  await address.items[1].run();
  assert.deepEqual(sys.calls.at(-1), ['copy', 'Main St 1, Berlin']);

  // The menu does not repeat what the card shows; the address view also has the hours and location.
  assert.deepEqual(entries.map((e) => e.id), ['contact', 'save', 'qr', 'address', 'links', 'language', 'exit']);
  const full = menu(make({ type: 'organization', address: 'Main St 1, Berlin', hours: 'Mon–Fri 9–18' }), sys).find((e) => e.id === 'address');
  assert.equal(full.label, 'Address and hours');
  assert.equal(full.hint, 'Berlin · Germany · Mon–Fri 9–18', 'the short location, not the street');
  assert.deepEqual((await full.run()).view.text, ['Main St 1, Berlin', 'Hours: Mon–Fri 9–18']);
  // Only a location: maps, but nothing to copy.
  const where = (await menu(make({ type: 'organization' }), sys).find((e) => e.id === 'address').run()).view;
  assert.deepEqual(where.text, ['Berlin · Germany']);
  assert.equal(where.items.length, 1);
  assert.ok(!menu(make({ type: 'organization', location: undefined }), sys).some((e) => e.id === 'address'));

  // People keep one entry per profile unless they ask for the list; one profile is never grouped.
  assert.ok(menu(make({ links: ['https://github.com/a', 'https://x.com/a'] }), sys).some((e) => e.id === 'link:github'));
  assert.ok(menu(make({ links: ['https://github.com/a', 'https://x.com/a'], menu: { links: 'list' } }), sys).some((e) => e.id === 'links'));
  assert.ok(menu(make({ type: 'organization', links: ['https://github.com/a'] }), sys).some((e) => e.id === 'link:github'));
  assert.throws(() => normalizeConfig({ name: 'X', menu: { links: 'grid' } }), /menu\.links/);
});

test('the QR entry lets the visitor pick the contact or the website', async () => {
  const entries = menu(make({ type: 'organization' }), fakeSystem());
  const qr = entries.find((e) => e.id === 'qr');
  const pick = (await qr.run()).view;
  assert.equal(pick.kind, 'list');
  assert.deepEqual(pick.items.map((i) => i.label), ['Contact card', 'Website']);
  const shown = (await pick.items[1].run()).view;
  assert.equal(shown.kind, 'qr');
  assert.match(shown.title, /Website/);
});

test('a published card shows its short contact link as the contact QR', async () => {
  const config = make({ type: 'organization' });
  const size = async (options) => {
    const pick = (await buildMenu(config, 'en', createTranslator('en', config.strings), fakeSystem(), options).find((e) => e.id === 'qr').run()).view;
    return (await pick.items[0].run()).view.modules.length;
  };
  assert.ok((await size({ packageName: 'acme' })) < (await size()));
});
