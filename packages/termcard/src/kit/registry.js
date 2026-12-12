/**
 * Template packages registered with Termcard Kit. A template package is an npm package named
 * `termcard-template-<name>` (optionally scoped) whose default export is
 *   { name, api: 1, render(config, ctx) → lines }.
 * A card names it in "template"; the card's runner loads and registers it (see ./load.js). Where
 * no code may run (the web builder, termcard.dev, the MCP server), nothing is registered and the
 * card falls back to its built-in template.
 */

export const TEMPLATE_API = 1;
/** `termcard-template-neon`, `@acme/termcard-template-brand`. */
export const TEMPLATE_PACKAGE = /^(@[a-z0-9][a-z0-9._~-]*\/)?termcard-template-[a-z0-9][a-z0-9._~-]*$/;

const registry = new Map();

/** Registers a template under its package name; returns the template. Throws on a malformed one. */
export function registerTemplate(packageName, template) {
  if (!TEMPLATE_PACKAGE.test(packageName)) throw new TypeError(`"${packageName}" is not a template package name (termcard-template-<name>)`);
  if (!template || typeof template.render !== 'function') throw new TypeError(`${packageName} has no render(config, ctx) function`);
  if (template.api !== undefined && template.api !== TEMPLATE_API) throw new TypeError(`${packageName} needs template API ${template.api}; this termcard supports ${TEMPLATE_API}`);
  registry.set(packageName, template);
  return template;
}

export const registeredTemplate = (name) => registry.get(name) ?? null;
export const unregisterTemplate = (name) => registry.delete(name);
