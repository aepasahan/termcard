/**
 * Termcard Kit: the open building blocks for drawing a card. Browser-safe (no Node.js built-ins).
 * The four built-in templates are made of these blocks; a template package gets this object in its
 * render context, so it always uses the same version as the card it draws. See docs/kit.md.
 */

import { displayWidth, wrap, localize, upper, stripProtocol } from '../text.js';
import { createTranslator, textDirection } from '../i18n/index.js';
import { themes } from '../config/themes.js';
import { borders } from '../render/borders.js';
import { iconFor } from '../render/icons.js';
import { toAnsi, toPlain, toHtml } from '../render/format.js';
import { encodeQr, qrLines } from '../render/qr.js';
import * as blocks from '../render/blocks.js';

export const kit = Object.freeze({
  version: 1,
  // text
  width: displayWidth,
  wrap,
  localize,
  upper,
  stripProtocol,
  translator: createTranslator,
  direction: textDirection,
  // lines and segments
  seg: blocks.seg,
  frame: blocks.frame,
  widthOf: blocks.widthOf,
  // layout
  beside: blocks.beside,
  stack: blocks.stack,
  frameCard: blocks.frameCard,
  borders,
  icon: iconFor,
  // blocks: (config, …) → lines
  context: blocks.blockContext,
  blocks: Object.freeze({
    logo: blocks.logoBlock,
    name: blocks.nameBlock,
    role: blocks.roleBlock,
    status: blocks.statusBlock,
    tagline: blocks.taglineBlock,
    rule: blocks.ruleBlock,
    description: blocks.descriptionBlock,
    contacts: blocks.contactsBlock,
    departments: blocks.departmentsBlock,
    clients: blocks.clientsBlock,
    location: blocks.locationLine,
    /** A QR code as lines of half-block characters (light modules drawn, for dark terminals). */
    qr: (text, { quiet = 2 } = {}) => qrLines(encodeQr(text), { depth: 0, quiet }).map((line) => [blocks.seg(line, 'text')]),
  }),
  // output
  paint: Object.freeze({ ansi: toAnsi, plain: toPlain, html: toHtml }),
  themes,
});
