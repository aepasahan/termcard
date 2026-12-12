/**
 * Termcard Kit building blocks: the pieces every card layout is made of, browser-safe.
 *
 * A layout is a list of lines; a line is a list of segments { text, role?, href?, frame?, art?, band? }.
 * `role` is a theme color (name, text, muted, faint, accent); `frame` marks border and padding that
 * the HTML renderer draws with CSS. Blocks turn a normalized config into lines; the layout helpers
 * combine lines (stack, beside) and put them in a box. Painters in ./format.js turn lines into
 * ANSI, plain text or HTML. See docs/kit.md.
 */

import { displayWidth, hasCase, localize, stripProtocol, upper, wrap } from '../text.js';
import { createTranslator } from '../i18n/index.js';
import { borders } from './borders.js';
import { iconFor } from './icons.js';

export const INDENT = '  ';

/** A segment of text in a theme role, optionally a link. */
export const seg = (text, role, href) => ({ text, role, href });
/** Border or padding: the HTML renderer replaces it with CSS. */
export const frame = (text, role) => ({ text, role, frame: true });
/** Visible width of a line, in terminal columns (CJK, Thai and emoji included). */
export const widthOf = (segments) => segments.reduce((n, s) => n + displayWidth(s.text), 0);

/** The name, split and letter-spaced as the card options say. Returns strings. */
export function nameLines(name, { nameStyle, splitName, letterSpacing }, lang) {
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

/**
 * The status line: the owner's own, or for an organization with open roles (and no "status": false)
 * an automatic "We're hiring".
 */
export function statusLine(config, lang, t = createTranslator(lang, config.strings)) {
  if (config.status) return localize(config.status, lang);
  if (config.type === 'organization' && config.autoStatus !== false && config.jobs?.length) return t('label.hiring');
  return '';
}

/** The contact rows the card shows, in the configured order: { label, value, href?, icon, wrap? }. */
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

/** A department contact's value and link: its email, else its phone, else its web page. */
export function departmentContact(contact) {
  if (contact.email) return { value: contact.email, href: `mailto:${contact.email}` };
  if (contact.phone) return { value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` };
  return { value: stripProtocol(contact.url), href: contact.url };
}

// ---------- layout helpers ----------

/**
 * Two blocks of lines next to each other, `gap` columns apart, or null when they don't fit in `width`.
 * The left block is padded to its widest line so the right block lines up.
 */
export function beside(left, right, gap, width = Infinity) {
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

/** Sections one under the other, a blank line between them; empty sections are skipped. */
export const stack = (sections) => sections.filter((s) => s.length).flatMap((s, i) => (i ? [[], ...s] : s));

/** Width the description wraps to: the card's inner width, or a comfortable default. */
export const descriptionWidth = (card, box = borders[card.border]) => (typeof card.width === 'number' && box ? card.width - 2 - card.padding * 2 : 46);

/** Room inside the frame for content, or Infinity for an auto-width card. */
export const usableWidthOf = (card) => (typeof card.width === 'number' && borders[card.border] ? card.width - 2 - card.padding * 2 : Infinity);

// ---------- blocks: each returns lines ----------

/** Context most blocks need: the language, its translator and the icon set. */
export function blockContext(config, lang, { iconSet = config.icons } = {}) {
  return { lang, t: createTranslator(lang, config.strings), iconSet, text: (value) => localize(value, lang) };
}

/** The text logo, in the accent color. `art` lets web output close the gaps between lines. */
export const logoBlock = (config) => (config.logo ? config.logo.map((line) => [{ ...seg(line, 'accent'), art: true }]) : []);

/** The name, as the card options style it. */
export function nameBlock(config, card, lang) {
  // A name is spelled the same in every language: if the card is in Turkish or Azerbaijani,
  // capitalize it with those rules everywhere (Elif → ELİF, not ELIF).
  const nameLocale = ['tr', 'az'].find((l) => config.language.available.includes(l)) ?? lang;
  return nameLines(config.name, card, nameLocale).map((n) => [seg(n, 'name')]);
}

export const roleBlock = (config, ctx) => {
  const role = roleLine(config, ctx.lang);
  return role ? [[seg(role, 'muted')]] : [];
};

/** What the owner is open to right now: a dot in the accent color, then the text. */
export const statusBlock = (config, ctx) => {
  const status = statusLine(config, ctx.lang, ctx.t);
  return status ? [[seg('● ', 'accent'), seg(status, 'text')]] : [];
};

export const taglineBlock = (config, ctx) => (config.tagline ? [[seg(ctx.text(config.tagline), 'accent')]] : []);

/** A short rule in the accent color. */
export const ruleBlock = () => [[seg('───', 'accent')]];

export const descriptionBlock = (config, ctx, width = 46) => (config.description ? wrap(ctx.text(config.description), width).map((line) => [seg(line, 'muted')]) : []);

/**
 * The card's contacts: an icon column, labels (card.labels) and values; long plain-text values (an
 * address) wrap, and continuation lines line up under the value.
 */
export function contactsBlock(config, card, ctx) {
  const rows = contactRows(config, ctx.t, ctx.iconSet, ctx.lang);
  const labelWidth = Math.max(0, ...rows.map((r) => displayWidth(r.label))) + 2;
  const icons = iconColumn(config, ctx);
  const prefixWidth = (icons.width ? icons.width + 1 : 0) + (card.labels ? labelWidth : 0);
  // As wide as the other values already make the card, or the description width, if wider.
  const widest = Math.max(0, ...rows.filter((r) => !r.wrap).map((r) => displayWidth(r.value)));
  const valueWidth = Math.max(24, widest, descriptionWidth(card) - prefixWidth);
  return rows.flatMap((r) => {
    const [first, ...rest] = r.wrap ? wrap(r.value, valueWidth) : [r.value];
    return [
      [...icons.cell(r.icon), ...(card.labels ? [seg(r.label + ' '.repeat(labelWidth - displayWidth(r.label)), 'muted')] : []), seg(first, 'text', r.href)],
      ...rest.map((line) => [seg(' '.repeat(prefixWidth)), seg(line, 'text')]),
    ];
  });
}

/** The icon column shared by the contacts and the location: its width and a padded cell. */
export function iconColumn(config, ctx) {
  const rows = contactRows(config, ctx.t, ctx.iconSet, ctx.lang);
  const width = Math.max(0, ...rows.map((r) => displayWidth(r.icon)), displayWidth(iconFor(ctx.iconSet, 'location')));
  return { width, cell: (glyph) => (width ? [seg(glyph + ' '.repeat(width - displayWidth(glyph) + 1), 'accent')] : []) };
}

/** Contacts by department (Sales, Support, Press). */
export function departmentsBlock(config, ctx) {
  const departments = (config.contacts ?? []).map((contact) => ({ label: ctx.text(contact.label), ...departmentContact(contact) }));
  const width = Math.max(0, ...departments.map((d) => displayWidth(d.label))) + 2;
  return departments.map((d) => [seg(d.label + ' '.repeat(width - displayWidth(d.label)), 'muted'), seg(d.value, 'text', d.href)]);
}

/** "Trusted by  Globex · Initech": the organization's clients, wrapped to `width`. */
export function clientsBlock(config, ctx, width = 56) {
  if (!config.clients?.length) return [];
  const label = ctx.t('label.trustedBy');
  const room = Math.max(20, width - displayWidth(label) - 2);
  return wrap(config.clients.join(' · '), room).map((line, i) => [seg(i ? ' '.repeat(displayWidth(label) + 2) : `${label}  `, 'faint'), seg(line, 'muted')]);
}

/** The location line, if the card shows it: { segments, right } so the box can align it right. */
export function locationLine(config, card, ctx) {
  if (!card.fields.includes('location') || !config.location) return null;
  const icons = iconColumn(config, ctx);
  return { right: card.locationAlign === 'right', segments: [...icons.cell(iconFor(ctx.iconSet, 'location')), seg(ctx.text(config.location), 'muted')] };
}

// ---------- the frame ----------

/**
 * Puts content in the card's frame. `body` holds lines (arrays of segments) or { segments, right }
 * for a right-aligned line. The card options give the border, padding, width, spacing and band.
 */
export function frameCard(body, card) {
  const content = body.map((l) => (Array.isArray(l) ? { segments: l, right: false } : l));
  const relaxed = card.spacing === 'relaxed';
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
