/**
 * Card layout. Produces format-independent lines of segments:
 *   { text, role?, href?, frame? }
 * `role` maps to a theme color, `frame` marks border/padding that the HTML
 * renderer replaces with CSS. Formatters live in ./format.js; the building blocks in ./blocks.js
 * (Termcard Kit). A card is drawn by its template: a built-in one, a declarative `layout` in the
 * config, or a template package registered with Termcard Kit (see ../kit/index.js).
 */

import { localize, wrap } from '../text.js';
import { createTranslator } from '../i18n/index.js';
import { templates } from '../config/templates.js';
import {
  INDENT, seg, frame, beside, stack, descriptionWidth, usableWidthOf, blockContext, logoBlock, nameBlock, roleBlock, statusBlock,
  taglineBlock, ruleBlock, descriptionBlock, contactsBlock, departmentsBlock, clientsBlock, locationLine, frameCard, roleLine, statusLine,
} from './blocks.js';
import { renderLayout } from '../kit/layout.js';
import { registeredTemplate } from '../kit/registry.js';
import { kit } from '../kit/kit.js';

export { roleLine, statusLine, contactRows, departmentContact } from './blocks.js';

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
 * The built-in templates (classic, compact, minimal, company). Options: { iconSet } overrides
 * config.icons (the web page uses this); { columns } is the terminal's width: a wide (company) card
 * that would not fit falls back to a stacked layout.
 */
export function builtInLayout(config, lang, { iconSet = config.icons, columns } = {}) {
  // With "card": false the card is still printed where no menu can be shown (pipes, --card).
  let card = config.card.enabled ? config.card : { ...config.card, ...templates.minimal };
  // The company layout puts the logo beside the name and contacts in two columns, when it fits.
  let wide = config.card.enabled && config.template === 'company';
  if (wide && columns && typeof card.width === 'number' && columns < card.width + INDENT.length) {
    wide = false;
    card = { ...card, width: 'auto' };
  }
  const ctx = blockContext(config, lang, { iconSet });
  const relaxed = card.spacing === 'relaxed';

  const sections = [];
  const logo = config.logo ? logoBlock(config) : null;
  const head = [...nameBlock(config, card, lang), ...roleBlock(config, ctx), ...statusBlock(config, ctx)];
  const brand = [...taglineBlock(config, ctx), ...(card.accentRule && config.tagline ? ruleBlock() : [])];
  const about = descriptionBlock(config, ctx, descriptionWidth(card));

  // Company layout: the logo on the left; name, role, status and tagline on the right.
  const usableWidth = usableWidthOf(card);
  const side = wide && logo && beside(logo, [...head, ...(brand.length ? [[], ...brand] : [])], 4, usableWidth);
  if (side) {
    sections.push(side, about);
  } else {
    if (logo) sections.push(logo);
    if (relaxed) sections.push(head, [...brand, ...about]);
    else sections.push([...head, ...brand, ...about]);
  }

  // Contacts by department (Sales, Support, Press): beside the card's own contacts on a company card.
  const rowLines = contactsBlock(config, card, ctx);
  const departmentLines = departmentsBlock(config, ctx);
  const grid = wide && departmentLines.length && rowLines.length && beside(rowLines, departmentLines, 4, usableWidth);
  if (grid) sections.push(grid);
  else sections.push(rowLines, departmentLines);

  if (config.clients?.length) sections.push(clientsBlock(config, ctx, Number.isFinite(usableWidth) ? usableWidth : 56));

  const body = stack(sections);
  const location = locationLine(config, card, ctx);
  if (location) body.push([], location);
  return frameCard(body, card);
}

/**
 * The card's lines. A declarative `layout` in the config wins; then a template package registered
 * with Termcard Kit; then the built-in templates. A template that throws falls back to the built-in
 * layout, so a broken template can never hide the card.
 */
export function layoutCard(config, lang, options = {}) {
  if (config.layout && config.card.enabled) return renderLayout(config, lang, options);
  const custom = config.card.enabled ? registeredTemplate(config.template) : null;
  if (custom) {
    try {
      const lines = custom.render(config, { kit, lang, columns: options.columns, iconSet: options.iconSet ?? config.icons, t: createTranslator(lang, config.strings) });
      if (Array.isArray(lines) && lines.every(Array.isArray)) return lines;
    } catch { /* fall back below */ }
  }
  return builtInLayout(config, lang, options);
}
