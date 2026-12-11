import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeConfig, ConfigError, layoutCard, layoutHeader, toPlain, toHtml, createVCard } from '../src/index.js';
import { createTranslator } from '../src/i18n/index.js';
import { buildMenu } from '../src/tui/actions.js';
import { relativeDate, jobColumns } from '../src/jobs.js';
import { renderWebPage, structuredData } from '../src/build/web.js';
import { createTermcardServer } from '../src/mcp/server.js';
import { runInteractive } from '../src/tui/app.js';
import { EventEmitter } from 'node:events';
import { DEMO_CARD } from '../src/demo.js';
import { displayWidth } from '../src/text.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));
const company = read('examples/company.json');
const NOW = Date.parse('2026-12-08T12:00:00Z');
const plain = (config, lang = 'en', options) => toPlain(layoutCard(config, lang, options));
const menu = (config, sys, lang = 'en') => buildMenu(config, lang, createTranslator(lang, config.strings), sys, { now: NOW });
const problems = (raw) => {
  try {
    normalizeConfig(raw);
    return [];
  } catch (error) {
    if (error instanceof ConfigError) return error.problems;
    throw error;
  }
};
const org = (overrides = {}) => normalizeConfig({ type: 'organization', name: 'Acme', email: 'hello@example.com', ...overrides });
const system = () => {
  const calls = [];
  return { calls, openExternal: async (url) => (calls.push(['open', url]), true), copyToClipboard: async (v) => (calls.push(['copy', v]), true), writeTempFile: () => '/tmp/x.vcf' };
};

test('personal and existing cards render exactly as in 1.12', () => {
  const baseline = JSON.parse(readFileSync(new URL('./fixtures/cards-1.12.json', import.meta.url), 'utf8'));
  for (const [key, expected] of Object.entries(baseline)) {
    const [file, lang] = key.split(':');
    const config = normalizeConfig(file === 'demo' ? DEMO_CARD : read(`examples/${file}.json`));
    const t = createTranslator(lang, config.strings);
    assert.equal(toPlain(layoutCard(config, lang)), expected.card, `${key} card`);
    assert.equal(toHtml(layoutCard(config, lang)), expected.html, `${key} html`);
    assert.deepEqual(buildMenu(config, lang, t).map((e) => `${e.id}|${e.icon}|${e.label}`), expected.menu, `${key} menu`);
  }
});

test('business fields are validated, capped and sanitized', () => {
  const config = normalizeConfig(company);
  assert.equal(config.cta.label, 'Book a demo');
  assert.equal(config.contacts.length, 3);
  assert.deepEqual(config.clients, ['Globex', 'Initech', 'Umbrella', 'Hooli']);
  assert.equal(config.jobs[0].remote, 'hybrid');
  assert.deepEqual(normalizeConfig({ name: 'A', jobs: ['Designer'] }).jobs, [{ title: 'Designer' }]);
  assert.equal(normalizeConfig({ name: 'A', clients: ['Glo\x1b[31mbex'] }).clients[0], 'Glo[31mbex', 'no escape character');

  const errors = problems({
    name: 'A',
    cta: { label: 'Go', url: 'javascript:alert(1)' },
    contacts: [{ label: 'Sales' }, { label: 'Press', email: 'not-an-email' }],
    clients: Array.from({ length: 9 }, (_, i) => `C${i}`),
    jobs: [{ title: 'Dev', remote: 'moon', type: 'gig', posted: '08/12/2026', description: 'x'.repeat(401), extra: 1 }],
  });
  for (const path of ['cta.url', 'contacts[0]', 'contacts[1].email', 'clients', 'jobs[0].remote', 'jobs[0].type', 'jobs[0].posted', 'jobs[0].description', 'jobs[0].extra']) {
    assert.ok(errors.some((p) => p.startsWith(path)), `${path} in ${errors.join(' | ')}`);
  }
  assert.ok(problems({ name: 'A', jobs: Array.from({ length: 13 }, () => 'Dev') }).some((p) => p.startsWith('jobs')));
  assert.ok(problems({ name: 'A', cta: { url: 'https://example.com' } }).some((p) => p.startsWith('cta.label')));
});

test('organizations with open roles say they are hiring, unless "status": false', () => {
  assert.match(plain(org({ jobs: ['Designer'] })), /● We're hiring/);
  assert.match(plain(org({ jobs: ['Designer'] }), 'tr'), /● /);
  assert.doesNotMatch(plain(org({ jobs: ['Designer'], status: false })), /●/);
  assert.match(plain(org({ jobs: ['Designer'], status: 'Hiring designers' })), /● Hiring designers/);
  assert.doesNotMatch(plain(normalizeConfig({ name: 'Jane', jobs: ['Designer'] })), /●/, 'people set their own status');
  assert.match(toPlain(layoutHeader(org({ jobs: ['Designer'] }), 'en')), /We're hiring/);
});

test('the company template: band, logo beside the name, contacts in two columns, clients', () => {
  const config = normalizeConfig(company);
  const lines = plain(config).split('\n');
  assert.ok(lines.every((l) => displayWidth(l) === displayWidth(lines[0])), 'a straight box');
  assert.ok(displayWidth(lines[0]) - 4 <= 66, 'at most 66 inner columns');
  assert.match(lines[1], /^ {2}│▀+│$/, 'band right under the top border');
  assert.ok(lines.some((l) => /█ ▀▄█.*Developer tools for data teams/.test(l)), 'logo beside the head');
  assert.ok(lines.some((l) => /Web\s+example\.com\s+Sales\s+sales@example\.com/.test(l)), 'two columns');
  assert.ok(lines.some((l) => /Trusted by {2}Globex · Initech · Umbrella · Hooli/.test(l)));
  // The web output keeps the band (as a styled line) and the department links.
  const html = toHtml(layoutCard(config, 'en'));
  assert.match(html, /class="accent band"/);
  assert.match(html, /href="mailto:sales@example.com"/);
});

test('a company card falls back to a stacked layout on a narrow terminal', () => {
  const config = normalizeConfig(company);
  const narrow = plain(config, 'en', { columns: 60 }).split('\n');
  assert.ok(narrow.every((l) => displayWidth(l) <= 60));
  assert.ok(!narrow.some((l) => /█.*Northwind/.test(l)), 'logo above the name');
  assert.ok(narrow.some((l) => /^ {2}│ {3}Sales {4}sales@example\.com/.test(l)), 'contacts stacked');
  assert.equal(plain(config, 'en', { columns: 120 }), plain(config));
  // Personal cards ignore the terminal width, as before.
  const person = normalizeConfig(read('examples/full.json'));
  assert.equal(plain(person, 'en', { columns: 40 }), plain(person));
});

test('card.band works on any template, with or without a frame', () => {
  assert.match(plain(normalizeConfig({ name: 'Jane', card: { band: true } })).split('\n')[1], /▀{10,}/);
  assert.match(plain(normalizeConfig({ name: 'Jane', template: 'minimal', card: { band: true } })).split('\n')[0], /^ {2}▀+$/);
  assert.ok(problems({ name: 'Jane', card: { band: 'yes' } }).length);
});

test('contacts are stacked after the rows on other templates', () => {
  const lines = plain(org({ contacts: [{ label: 'Sales', phone: '+49 30 1' }, { label: 'Docs', url: 'https://example.com/docs' }] })).split('\n');
  assert.ok(lines.some((l) => /Sales {2}\+49 30 1/.test(l)));
  assert.ok(lines.some((l) => /Docs {3}example\.com\/docs/.test(l)));
  const html = toHtml(layoutCard(org({ contacts: [{ label: 'Sales', phone: '+49 (30) 1' }] }), 'en'));
  assert.match(html, /href="tel:\+49301"/);
});

test('the call to action comes first and is highlighted, even with a custom menu', async () => {
  const sys = system();
  const entries = menu(normalizeConfig(company), sys);
  assert.equal(entries[0].id, 'cta');
  assert.equal(entries[0].icon, '»');
  assert.equal(entries[0].label, 'Book a demo');
  assert.equal(entries[0].highlight, true);
  assert.equal(entries.filter((e) => e.highlight).length, 1);
  await entries[0].run();
  assert.deepEqual(sys.calls, [['open', 'https://example.com/demo']]);

  const custom = menu(org({ cta: { label: 'Call us', url: 'https://example.com/call' }, jobs: ['Dev'], menu: { items: ['contact', 'exit'] } }));
  assert.deepEqual(custom.map((e) => e.id), ['cta', 'contact', 'jobs', 'exit']);
  assert.equal(menu(org({ cta: { label: 'Go', url: 'https://example.com' }, menu: { items: ['contact', 'cta'] } })).at(-1).id, 'cta');
  assert.equal(menu(org({ cta: { label: 'Go', url: 'https://example.com' } }))[0].hint, 'Opens example.com in your browser.');
});

test('open roles: an aligned list, a detail view and its actions', async () => {
  const sys = system();
  const config = normalizeConfig(company);
  const jobs = menu(config, sys).find((e) => e.id === 'jobs');
  assert.equal(jobs.label, 'Open roles (3)');
  const { view } = await jobs.run();
  assert.equal(view.kind, 'list');
  assert.equal(view.items.length, 3);
  const [a, b] = view.items.map((i) => i.label);
  assert.equal(a.indexOf('Berlin'), b.indexOf('Remote'), 'columns line up');
  assert.equal(a.indexOf('€85'), b.indexOf('€70'));
  assert.equal(view.items[0].hint, 'Full-time · Berlin · Hybrid · Posted 2 days ago');

  const detail = (await view.items[0].run()).view;
  assert.equal(detail.kind, 'list', 'reuses the list view');
  assert.equal(detail.title, 'Senior Backend Engineer');
  assert.deepEqual(detail.text.slice(0, 2), ['Full-time · Berlin · Hybrid · Posted 2 days ago', '€85–105k']);
  assert.ok(detail.text.includes('Apply: example.com/jobs/backend'));
  // Styled like the card: meta muted, salary accent, description and values in normal text.
  assert.deepEqual(detail.segments.map((line) => line.map((seg) => seg.role)), [['muted'], ['accent'], ['text'], ['muted', 'text'], ['muted', 'text']]);
  const html = toHtml(detail.segments);
  assert.match(html, /<span class="muted">Full-time · Berlin · Hybrid · Posted 2 days ago<\/span>/);
  assert.match(html, /<span class="accent">€85–105k<\/span>/);
  assert.match(html, /<span class="muted">Apply: <\/span><a href="https:\/\/example.com\/jobs\/backend"[^>]*><span class="text">example.com\/jobs\/backend<\/span><\/a>/);
  assert.doesNotMatch(toPlain(detail.segments), /\x1b/);
  assert.ok(detail.text.includes('Ask: jobs@example.com'));
  assert.deepEqual(detail.items.map((i) => i.label), ['Apply now', 'Email the hiring manager', 'Copy the link']);
  for (const item of detail.items) await item.run();
  assert.deepEqual(sys.calls, [
    ['open', 'https://example.com/jobs/backend'],
    ['open', 'mailto:jobs@example.com?subject=Senior%20Backend%20Engineer'],
    ['copy', 'https://example.com/jobs/backend'],
  ]);

  // A role without a page or its own email: ask the organization.
  const intern = (await (await menu(org({ jobs: ['Intern'] })).find((e) => e.id === 'jobs').run()).view.items[0].run()).view;
  assert.deepEqual(intern.items.map((i) => i.label), ['Email the hiring manager']);
  assert.equal(menu(org()).find((e) => e.id === 'jobs'), undefined);
});

test('open roles are translated in every language', async () => {
  const config = normalizeConfig({ ...company, language: { available: ['de', 'ja', 'ar'] } });
  for (const lang of ['de', 'ja', 'ar']) {
    const jobs = menu(config, undefined, lang).find((e) => e.id === 'jobs');
    assert.doesNotMatch(jobs.label, /Open roles/);
    const detail = (await (await jobs.run()).view.items[0].run()).view;
    assert.doesNotMatch(detail.text[0], /Full-time|Posted/, lang);
  }
});

test('relative dates and columns', () => {
  assert.equal(relativeDate('2026-12-07', 'en', NOW), 'yesterday');
  assert.equal(relativeDate('2026-12-06', 'en', NOW), '2 days ago');
  assert.equal(relativeDate('2026-11-24', 'en', NOW), '2 weeks ago');
  assert.equal(relativeDate('2026-09-01', 'en', NOW), '3 months ago');
  assert.notEqual(relativeDate('2026-12-06', 'tr', NOW), '2 days ago');
  assert.equal(relativeDate('2026-12-06', 'xx-invalid-', NOW), '2026-12-06');
  const t = createTranslator('en');
  assert.deepEqual(jobColumns([{ title: 'A' }, { title: 'Longer', salary: '€1' }], 'en', t), ['A', 'Longer   €1']);
});

test('the vCard carries department contacts with their labels', () => {
  const vcard = createVCard(normalizeConfig(company), 'en');
  assert.match(vcard, /item1\.EMAIL;TYPE=INTERNET:sales@example\.com\r\nitem1\.X-ABLabel:Sales/);
  assert.match(vcard, /item3\.X-ABLabel:Press/);
  assert.doesNotMatch(createVCard(normalizeConfig(company), 'en', { compact: true }), /item1/);
});

test('the web page lists the call to action and open roles, with JobPosting data', () => {
  const config = normalizeConfig(company);
  const html = renderWebPage(config, { command: 'npx northwind' });
  const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(ld.length, 4);
  assert.equal(ld[0]['@type'], 'Organization');
  assert.deepEqual(ld[0].contactPoint.map((c) => c.contactType), ['Sales', 'Support', 'Press']);
  const posting = ld.find((item) => item.title === 'Senior Backend Engineer');
  assert.equal(posting['@type'], 'JobPosting');
  assert.equal(posting.datePosted, '2026-12-06');
  assert.equal(posting.employmentType, 'FULL_TIME');
  assert.equal(posting.hiringOrganization.name, 'Northwind Labs');
  assert.equal(ld.find((item) => item.title === 'Developer Advocate').jobLocationType, 'TELECOMMUTE');
  assert.match(html, /» <a href="https:\/\/example\.com\/demo"/);
  assert.match(html, /Open roles \(3\)/);
  assert.match(html, /Posted Dec 6, 2026/);
  // Text can never close the script tag; people get no structured data.
  const evil = normalizeConfig({ ...company, jobs: [{ title: '</script><b>x' }] });
  assert.doesNotMatch(renderWebPage(evil, { command: 'npx x' }), /<\/script><b>/);
  assert.deepEqual(structuredData(normalizeConfig({ name: 'Jane' }), 'en'), []);
});

test('MCP: get_card and list_open_roles return the business fields', async () => {
  const server = createTermcardServer({ pinned: { config: normalizeConfig(company), packageName: 'northwind' } });
  const call = async (name, args = {}) => (await server.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result;
  const card = (await call('get_card')).structuredContent;
  assert.equal(card.cta.url, 'https://example.com/demo');
  assert.equal(card.contacts[0].label, 'Sales');
  assert.equal(card.clients.length, 4);
  assert.equal(card.jobs.length, 3);
  const roles = await call('list_open_roles');
  assert.equal(roles.structuredContent.count, 3);
  assert.equal(roles.structuredContent.jobs[2].email, 'jobs@example.com');
  assert.equal(roles.structuredContent.jobs[1].email, 'hello@example.com', 'falls back to the card email');
  assert.match(roles.content[0].text, /Senior Backend Engineer/);
  const none = createTermcardServer({ pinned: { config: org(), packageName: 'acme' } });
  const empty = (await none.handle({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_open_roles', arguments: {} } })).result.structuredContent;
  assert.deepEqual(empty.jobs, []);
  const options = (await call('list_card_options')).structuredContent;
  for (const field of ['cta', 'contacts', 'clients', 'jobs']) assert.ok(options.fields[field], field);
  assert.ok(options.templates.choices.company);
  const preview = (await call('preview_card', { config: company })).structuredContent;
  assert.equal(preview.valid, true);
  assert.match(preview.preview, /Open roles \(3\)/);
});

/** Runs the interactive card with fake streams, presses keys and returns what was printed. */
async function drive(config, keys = [], { depth = 0, columns = 100 } = {}) {
  const stdout = Object.assign(new EventEmitter(), { isTTY: true, columns, rows: 60, output: '' });
  stdout.write = (chunk) => ((stdout.output += chunk), true);
  const stdin = Object.assign(new EventEmitter(), { isTTY: true, setRawMode() {}, resume() {}, pause() {} });
  const done = runInteractive(config, { lang: 'en', depth, stdin, stdout });
  const frames = [];
  const tick = () => new Promise((r) => setTimeout(r, 5));
  await tick();
  frames.push(stdout.output);
  for (const key of keys) {
    stdin.emit('keypress', undefined, { name: key });
    await tick();
    frames.push(stdout.output);
  }
  stdin.emit('keypress', 'q', { name: 'q' });
  await done;
  return frames.map((f, i) => (i ? f.slice(frames[i - 1].length) : f));
}

test('the menu opens with the call to action selected', async () => {
  const [first] = await drive(normalizeConfig(company));
  assert.match(first, /\n {2}› » Book a demo\n/);
  assert.match(first, /Pick a 20-minute slot with our team\./, 'its hint is shown');
  const [plainCard] = await drive(normalizeConfig(read('examples/full.json')));
  assert.match(plainCard, /\n {2}› /, 'other cards still open on their first entry');
});

test('the job detail view is styled like the card and wraps to its width', async () => {
  const frames = await drive(normalizeConfig(company), ['down', 'down', 'down', 'down', 'return', 'return'], { depth: 256 });
  const detail = frames.at(-1);
  const line = (text) => detail.split('\n').find((l) => l.includes(text));
  assert.doesNotMatch(line('Posted'), /\x1b\[1[;m]/, 'meta is not bold');
  assert.doesNotMatch(line('Own the pipeline'), /\x1b\[1[;m]/, 'description is not bold');
  assert.match(line('Apply:'), /example\.com\/jobs\/backend/);
  assert.match(detail.split('\n').find((l) => /Back(\x1b\[0m)?$/.test(l)), /← /, 'Back has an icon like the other entries');
  const plainFrames = await drive(normalizeConfig(company), ['down', 'down', 'down', 'down', 'return', 'return']);
  const plainDetail = plainFrames.at(-1);
  assert.doesNotMatch(plainDetail, /\x1b\[[\d;]*m/);
  assert.match(plainDetail, /Full-time · Berlin · Hybrid · Posted /);
  assert.match(plainDetail, /Apply: example\.com\/jobs\/backend/);
  // The description wraps to the card's width, not past it.
  const cardWidth = displayWidth(plainFrames[0].split('\n').find((l) => l.includes('╭')));
  for (const l of plainDetail.split('\n').filter((x) => /pipeline|Rust|slow things/.test(x))) assert.ok(displayWidth(l) <= cardWidth, l);
});

test('a company card\'s People open colleague cards in place; other section links open the browser', async () => {
  const { buildMenu } = await import('../src/tui/actions.js');
  const { createTranslator } = await import('../src/i18n/index.js');
  const { normalizeConfig } = await import('../src/config/schema.js');
  const config = normalizeConfig({ type: 'organization', name: 'Acme', sections: [{ title: 'People (2)', items: [
    { label: 'Ali Kaya', description: 'Engineer', url: 'https://termcard.dev/acme/ali' },
    { label: 'Blog', url: 'https://acme.com/blog' },
  ] }] });
  const opened = [];
  const browsed = [];
  const sys = { openExternal: async (url) => (browsed.push(url), true), copyToClipboard: async () => true };
  const menu = buildMenu(config, 'en', createTranslator('en', config.strings), sys, { openCard: async (handle) => (opened.push(handle), { card: { handle } }) });
  const people = menu.find((e) => e.label === 'People (2)');
  const { view } = await people.run();
  assert.deepEqual(await view.items[0].run(), { card: { handle: 'acme/ali' } });
  await view.items[1].run();
  assert.deepEqual([opened, browsed], [['acme/ali'], ['https://acme.com/blog']]);
});
