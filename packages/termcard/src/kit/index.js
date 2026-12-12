/**
 * termcard/kit — Termcard Kit, browser-safe: the building blocks, declarative layouts and the
 * template registry. Loading a template package from disk is Node-only: termcard/kit/load.
 *
 *   import { kit, registerTemplate, layoutCard, normalizeConfig } from 'termcard/kit';
 */

export { kit } from './kit.js';
export { registerTemplate, registeredTemplate, unregisterTemplate, TEMPLATE_API, TEMPLATE_PACKAGE } from './registry.js';
export { LAYOUT_BLOCKS, LAYOUT_LIMITS, renderLayout } from './layout.js';
export { layoutCard, builtInLayout, layoutHeader } from '../render/card.js';
export { normalizeConfig, ConfigError } from '../config/schema.js';
export { toAnsi, toPlain, toHtml } from '../render/format.js';
export { themes } from '../config/themes.js';
