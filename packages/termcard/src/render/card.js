/**
 * Card layout. Produces format-independent lines of segments:
 *   { text, role?, href?, frame? }
 * `role` maps to a theme color, `frame` marks border/padding that the HTML
 * renderer replaces with CSS. Formatters live in ./format.js.
 */

import { displayWidth, hasCase, localize, stripProtocol, upper, wrap } from '../text.js';
import { createTranslator } from '../i18n/index.js';
import { borders } from './borders.js';
import { iconFor } from './icons.js';
import { templates } from '../config/templates.js';

const INDENT = '  ';
const seg = (text, role, href) => ({ text, role, href });
const frame = (text, role) => ({ text, role, frame: true });
const widthOf = (segments) => segments.reduce((n, s) => n + displayWidth(s.text), 0);

function nameLines(name, { nameStyle, splitName, letterSpacing }, lang) {
  const words = name.split(/\s+/);
  const parts = splitName && words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name];
  // "spaced" is uppercase with one space between letters; letterSpacing (0–3) overrides the gap.
  const gap = ' '.repeat(letterSpacing ?? (nameStyle === 'spaced' ? 1 : 0));
  return parts.map((part) => {
    // Scripts without case (Arabic, Devanagari, CJK, …) are shown as written: spacing would break them.
    if (!hasCase(part)) return part;
    const text = nameStyle === 'plain' ? part : upper(part, lang);
    return gap ? [...text].join(gap) : text;
  });
}

/** "Title · Organization", as on a printed business card (an organization's card is its own organization). */
export function roleLine(config, lang) {
  const company = config.type === 'organization' ? '' : config.organization;
  return [localize(config.title, lang), company].filter(Boolean).join(' · ');
}

/** The contact rows the card shows, in the configured order. */
export function contactRows(config, t, iconSet = config.icons, lang = config.language.available[0]) {
  const rows = {
    website: config.website && { label: t('label.website'), value: stripProtocol(config.website), href: config.website, icon: iconFor(iconSet, 'website') },
    email: config.email && { label: t('label.email'), value: config.email, href: `mailto:${config.email}`, icon: iconFor(iconSet, 'email') },
    phone: config.phone && { label: t('label.phone'), value: config.phone, href: `tel:${config.phone.replace(/[^\d+]/g, '')}`, icon: iconFor(iconSet, 'phone') },
  };
  // Address and hours are plain text, not links.
  if (config.address) rows.address = { label: t('label.address'), value: localize(config.address, lang), icon: iconFor(iconSet, 'address'), wrap: true };
  if (config.hours) rows.hours = { label: t('label.hours'), value: localize(config.hours, lang), icon: iconFor(iconSet, 'hours'), wrap: true };
  for (const link of config.links) {
    rows[link.id] = { label: link.label, value: stripProtocol(link.url), href: link.url, icon: iconFor(iconSet, 'link', link) };
  }
  return config.card.fields.filter((f) => f !== 'location').map((f) => rows[f]).filter(Boolean);
}

/**
 * Two blocks of lines next to each other, `gap` columns apart, or null when they don't fit in `width`.
 * The left block is padded to its widest line so the right block lines up.
 */
function sideBySide(left, right, gap, width) {
  const leftWidth = Math.max(0, ...left.map(widthOf));
  const rightWidth = Math.max(0, ...right.map(widthOf));
  if (leftWidth + gap + rightWidth > width) return null;
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => {
    const l = left[i] ?? [];
    const r = right[i] ?? [];
    if (!r.length) return l;
    return [...l, seg(' '.repeat(leftWidth - widthOf(l) + gap)), ...r];
  });
}

/** Width that the description wraps to: the card's inner width, or a comfortable default. */
const descriptionWidth = (card, box) => (typeof card.width === 'number' && box ? card.width - 2 - card.padding * 2 : 46);

/**
 * The status line: the owner's own, or for an organization with open roles (and no "status": false)
 * an automatic "We're hiring".
 */
export function statusLine(config, lang, t = createTranslator(lang, config.strings)) {
  if (config.status) return localize(config.status, lang);
  if (config.type === 'organization' && config.autoStatus !== false && config.jobs?.length) return t('label.hiring');
  return '';
}

/** A department contact's value and link: its email, else its phone, else its web page. */
export function departmentContact(contact) {
  if (contact.email) return { value: contact.email, href: `mailto:${contact.email}` };
  if (contact.phone) return { value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` };
  return { value: stripProtocol(contact.url), href: contact.url };
}

/** One-line header shown above the menu when the card itself is turned off. */
export function layoutHeader(config, lang) {
  const text = (value) => localize(value, lang);
  const first = [seg(config.name, 'name')];
  if (config.tagline) first.push(seg('  ·  ', 'faint'), seg(text(config.tagline), 'accent'));
  const lines = [first];
  const role = roleLine(config, lang);
  if (role) lines.push([seg(role, 'muted')]);
  const status = statusLine(config, lang);
  if (status) lines.push([seg('● ', 'accent'), seg(status, 'text')]);
  if (config.description) for (const line of wrap(text(config.description), 60)) lines.push([seg(line, 'muted')]);
  return lines.map((line) => [frame(INDENT), ...line]);
}

/**
 * Options: { iconSet } overrides config.icons (the web page uses this); { columns } is the terminal's
 * width: a wide (company) card that would not fit falls back to a stacked layout.
 */
export function layoutCard(config, lang, { iconSet = config.icons, columns } = {}) {
  // With "card": false the card is still printed where no menu can be shown (pipes, --card).
  let card = config.card.enabled ? config.card : { ...config.card, ...templates.minimal };
  // The company layout puts the logo beside the name and contacts in two columns, when it fits.
  let wide = config.card.enabled && config.template === 'company';
  if (wide && columns && typeof card.width === 'number' && columns < card.width + INDENT.length) {
    wide = false;
    card = { ...card, width: 'auto' };
  }
  const t = createTranslator(lang, config.strings);
  const text = (value) => localize(value, lang);
  const relaxed = card.spacing === 'relaxed';

  // Content sections; blank lines are inserted between them.
  const sections = [];
  // `art` lets web output close the gaps between lines, as terminals do for block characters.
  const logo = config.logo ? config.logo.map((line) => [{ ...seg(line, 'accent'), art: true }]) : null;
  // A name is spelled the same in every language: if the card is in Turkish or Azerbaijani,
  // capitalize it with those rules everywhere (Elif → ELİF, not ELIF).
  const nameLocale = ['tr', 'az'].find((l) => config.language.available.includes(l)) ?? lang;
  const head = nameLines(config.name, card, nameLocale).map((n) => [seg(n, 'name')]);
  const role = roleLine(config, lang);
  if (role) head.push([seg(role, 'muted')]);
  // What the owner is open to right now: a dot in the accent color, then the text.
  const status = statusLine(config, lang, t);
  if (status) head.push([seg('● ', 'accent'), seg(status, 'text')]);

  const brand = [];
  if (config.tagline) brand.push([seg(text(config.tagline), 'accent')]);
  if (card.accentRule && config.tagline) brand.push([seg('───', 'accent')]);
  const about = [];
  if (config.description) {
    for (const line of wrap(text(config.description), descriptionWidth(card, borders[card.border]))) about.push([seg(line, 'muted')]);
  }

  // Company layout: the logo on the left; name, role, status and tagline on the right.
  const usableWidth = typeof card.width === 'number' && borders[card.border] ? card.width - 2 - card.padding * 2 : Infinity;
  const beside = wide && logo && sideBySide(logo, [...head, ...(brand.length ? [[], ...brand] : [])], 4, usableWidth);
  if (beside) {
    sections.push(beside, about);
  } else {
    if (logo) sections.push(logo);
    if (relaxed) sections.push(head, [...brand, ...about]);
    else sections.push([...head, ...brand, ...about]);
  }

  const rows = contactRows(config, t, iconSet, lang);
  const labelWidth = Math.max(0, ...rows.map((r) => displayWidth(r.label))) + 2;
  const iconWidth = Math.max(0, ...rows.map((r) => displayWidth(r.icon)), displayWidth(iconFor(iconSet, 'location')));
  const icon = (glyph) => (iconWidth ? [seg(glyph + ' '.repeat(iconWidth - displayWidth(glyph) + 1), 'accent')] : []);
  // Long plain-text values (an address) wrap; continuation lines line up under the value.
  const prefixWidth = (iconWidth ? iconWidth + 1 : 0) + (card.labels ? labelWidth : 0);
  // As wide as the other values already make the card, or the description width, if wider.
  const widest = Math.max(0, ...rows.filter((r) => !r.wrap).map((r) => displayWidth(r.value)));
  const valueWidth = Math.max(24, widest, descriptionWidth(card, borders[card.border]) - prefixWidth);
  const rowLines = rows.flatMap((r) => {
    const [first, ...rest] = r.wrap ? wrap(r.value, valueWidth) : [r.value];
    return [
      [...icon(r.icon), ...(card.labels ? [seg(r.label + ' '.repeat(labelWidth - displayWidth(r.label)), 'muted')] : []), seg(first, 'text', r.href)],
      ...rest.map((line) => [seg(' '.repeat(prefixWidth)), seg(line, 'text')]),
    ];
  });
  // Contacts by department (Sales, Support, Press): beside the card's own contacts on a company card.
  const departments = (config.contacts ?? []).map((contact) => ({ label: text(contact.label), ...departmentContact(contact) }));
  const departmentWidth = Math.max(0, ...departments.map((d) => displayWidth(d.label))) + 2;
  const departmentLines = departments.map((d) => [
    seg(d.label + ' '.repeat(departmentWidth - displayWidth(d.label)), 'muted'),
    seg(d.value, 'text', d.href),
  ]);
  const grid = wide && departmentLines.length && rowLines.length && sideBySide(rowLines, departmentLines, 4, usableWidth);
  if (grid) sections.push(grid);
  else sections.push(rowLines, departmentLines);

  // "Trusted by  Globex · Initech": the organization's clients.
  if (config.clients?.length) {
    const label = t('label.trustedBy');
    const room = Math.max(20, (Number.isFinite(usableWidth) ? usableWidth : 56) - displayWidth(label) - 2);
    sections.push(
      wrap(config.clients.join(' · '), room).map((line, i) => [seg(i ? ' '.repeat(displayWidth(label) + 2) : `${label}  `, 'faint'), seg(line, 'muted')]),
    );
  }

  const location =
    card.fields.includes('location') && config.location ? [...icon(iconFor(iconSet, 'location')), seg(text(config.location), 'muted')] : null;
  const body = sections.filter((s) => s.length).flatMap((s, i) => (i ? [[], ...s] : s));
  if (location) body.push([], { right: card.locationAlign === 'right', segments: location });

  // Normalize to { segments, right } and compute the inner width.
  const content = body.map((l) => (Array.isArray(l) ? { segments: l, right: false } : l));
  const pad = card.padding;
  const box = borders[card.border];
  const contentWidth = Math.max(...content.map((l) => widthOf(l.segments)));
  const innerWidth = Math.max(contentWidth + pad * 2, card.width === 'auto' || !box ? 0 : card.width - 2);
  const usable = innerWidth - pad * 2;

  const place = ({ segments, right }) => {
    const fill = seg(' '.repeat(Math.max(0, usable - widthOf(segments))));
    return right ? [fill, ...segments] : [...segments, fill];
  };

  if (!box) {
    const band = card.band ? [[frame(INDENT), { ...seg('▀'.repeat(contentWidth), 'accent'), band: true }]] : [];
    return [...band, ...content.map((l) => [frame(INDENT), ...(l.right ? place(l) : l.segments)])];
  }

  const row = (segments) => [frame(INDENT), frame(box.v, 'faint'), frame(' '.repeat(pad)), ...segments, frame(' '.repeat(pad)), frame(box.v, 'faint')];
  const blank = row([seg(' '.repeat(usable))]);
  // A band in the accent color across the top of the card. `band` lets web output draw it with CSS.
  const band = card.band
    ? [[frame(INDENT), frame(box.v, 'faint'), frame('▀'.repeat(pad), 'accent'), { ...seg('▀'.repeat(usable), 'accent'), band: true }, frame('▀'.repeat(pad), 'accent'), frame(box.v, 'faint')]]
    : [];
  return [
    [frame(INDENT), frame(box.tl + box.h.repeat(innerWidth) + box.tr, 'faint')],
    ...band,
    ...(relaxed ? [blank] : []),
    ...content.map((l) => row(place(l))),
    ...(relaxed ? [blank] : []),
    [frame(INDENT), frame(box.bl + box.h.repeat(innerWidth) + box.br, 'faint')],
  ];
}
