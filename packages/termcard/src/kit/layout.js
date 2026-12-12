/**
 * Declarative layouts: a card config's "layout" arranges Termcard Kit blocks without any code, so it is
 * safe everywhere a card is drawn (terminal, web page, termcard.dev, the MCP server):
 *
 *   "layout": [
 *     "logo",
 *     { "columns": [["name", "role", "status"], ["contacts"]], "gap": 4 },
 *     ["tagline", "rule", "description"],
 *     "location"
 *   ]
 *
 * Each entry is a section; a blank line separates sections. An entry is a block name, a list of
 * blocks shown one under the other, or { columns: [[…], […]], gap } for two or three columns side by
 * side, which stack when the terminal is too narrow. The frame comes from "card" (border, padding,
 * width, spacing, band, labels, nameStyle…).
 */

import {
  INDENT, beside, stack, descriptionWidth, usableWidthOf, blockContext, logoBlock, nameBlock, roleBlock, statusBlock, taglineBlock,
  ruleBlock, descriptionBlock, contactsBlock, departmentsBlock, clientsBlock, locationLine, frameCard,
} from '../render/blocks.js';

export const LAYOUT_BLOCKS = ['logo', 'name', 'role', 'status', 'tagline', 'rule', 'description', 'contacts', 'departments', 'clients', 'location'];
export const LAYOUT_LIMITS = { sections: 12, blocks: 8, columns: 3, gapMin: 1, gapMax: 8 };

/**
 * Validates a layout with the config checker `c`; returns the normalized layout
 * ({ blocks } or { columns, gap } per section) or null when absent.
 */
export function normalizeLayout(c, raw) {
  if (raw === undefined || raw === null) return null;
  if (!Array.isArray(raw) || !raw.length) return c.fail('layout', 'must be a non-empty list of sections'), null;
  if (raw.length > LAYOUT_LIMITS.sections) c.fail('layout', `can have at most ${LAYOUT_LIMITS.sections} sections`);
  const blocks = (value, at) => {
    const list = typeof value === 'string' ? [value] : value;
    if (!Array.isArray(list) || !list.length) return c.fail(at, 'must be a block name or a list of block names'), [];
    if (list.length > LAYOUT_LIMITS.blocks) c.fail(at, `can have at most ${LAYOUT_LIMITS.blocks} blocks`);
    return list.filter((b) => {
      if (LAYOUT_BLOCKS.includes(b)) return true;
      c.fail(at, `unknown block "${b}" (blocks: ${LAYOUT_BLOCKS.join(', ')})`);
      return false;
    });
  };
  return raw.slice(0, LAYOUT_LIMITS.sections).map((entry, i) => {
    const at = `layout[${i}]`;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      c.unknownKeys(at, entry, ['columns', 'gap']);
      const cols = Array.isArray(entry.columns) ? entry.columns : [];
      if (cols.length < 2 || cols.length > LAYOUT_LIMITS.columns) c.fail(`${at}.columns`, `must list 2 to ${LAYOUT_LIMITS.columns} columns`);
      const gap = c.integer(`${at}.gap`, entry.gap, { min: LAYOUT_LIMITS.gapMin, max: LAYOUT_LIMITS.gapMax, fallback: 4 });
      return { columns: cols.slice(0, LAYOUT_LIMITS.columns).map((col, j) => blocks(col, `${at}.columns[${j}]`)), gap };
    }
    return { blocks: blocks(entry, at) };
  });
}

/** One block's lines. The location is a { segments, right } line when it stands alone. */
function blockLines(name, config, card, ctx, lang, alone) {
  switch (name) {
    case 'logo': return logoBlock(config);
    case 'name': return nameBlock(config, card, lang);
    case 'role': return roleBlock(config, ctx);
    case 'status': return statusBlock(config, ctx);
    case 'tagline': return taglineBlock(config, ctx);
    case 'rule': return ruleBlock();
    case 'description': return descriptionBlock(config, ctx, descriptionWidth(card));
    case 'contacts': return contactsBlock(config, card, ctx);
    case 'departments': return departmentsBlock(config, ctx);
    case 'clients': {
      const usable = usableWidthOf(card);
      return clientsBlock(config, ctx, Number.isFinite(usable) ? usable : 56);
    }
    case 'location': {
      const line = locationLine(config, card, ctx);
      if (!line) return [];
      return alone ? [line] : [line.segments];
    }
    default: return [];
  }
}

/** Draws a card with a declarative layout. Options as layoutCard: { iconSet, columns }. */
export function renderLayout(config, lang, { iconSet = config.icons, columns } = {}) {
  let card = config.card;
  let sideBySide = true;
  // On a terminal narrower than the card, the card takes its natural width and columns stack.
  if (columns && typeof card.width === 'number' && columns < card.width + INDENT.length) {
    card = { ...card, width: 'auto' };
    sideBySide = false;
  }
  const ctx = blockContext(config, lang, { iconSet });
  const sections = [];
  for (const section of config.layout) {
    if (section.columns) {
      const cols = section.columns.map((list) => list.flatMap((b) => blockLines(b, config, card, ctx, lang, false))).filter((l) => l.length);
      let joined = cols[0] ?? [];
      for (const next of cols.slice(1)) {
        const side = sideBySide && beside(joined, next, section.gap, usableWidthOf(card));
        if (side) joined = side;
        else { sections.push(joined); joined = next; }
      }
      sections.push(joined);
    } else {
      const alone = section.blocks.length === 1;
      sections.push(section.blocks.flatMap((b) => blockLines(b, config, card, ctx, lang, alone)));
    }
  }
  const body = stack(sections);
  return frameCard(body.length ? body : [[]], card);
}
