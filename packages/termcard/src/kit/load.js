/**
 * Loads the template package a card names ("template": "termcard-template-neon") from the card's own
 * folder, and registers it. Node.js only. A card that can't load its template still opens, with
 * the built-in template.
 */

import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { registerTemplate, registeredTemplate, TEMPLATE_PACKAGE } from './registry.js';

/**
 * `name`: a template package name (resolved from `fromDir`'s node_modules) or a path to a template
 * file or folder (for `termcard preview --template ./my-template`). Returns the registered name, or
 * null when it could not be loaded (`onError` receives the reason).
 */
export async function loadTemplate(name, fromDir = process.cwd(), { onError } = {}) {
  try {
    let file;
    let packageName = name;
    if (TEMPLATE_PACKAGE.test(name)) {
      if (registeredTemplate(name)) return name;
      file = createRequire(join(resolve(fromDir), 'package.json')).resolve(name);
    } else {
      const path = resolve(fromDir, name);
      const pkgFile = join(path, 'package.json');
      if (existsSync(pkgFile)) {
        const pkg = createRequire(pkgFile)('./package.json');
        packageName = pkg.name;
        file = createRequire(pkgFile).resolve(path);
      } else {
        file = path;
        packageName = 'termcard-template-local';
      }
    }
    const mod = await import(pathToFileURL(file).href);
    registerTemplate(packageName, mod.default ?? mod.template);
    return packageName;
  } catch (error) {
    onError?.(error);
    return null;
  }
}
