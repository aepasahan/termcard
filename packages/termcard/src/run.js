/** Entry point used by every generated card package: `npx <name>`. */

import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config/load.js';
import { ConfigError } from './config/schema.js';
import { detectLanguage, createTranslator } from './i18n/index.js';
import { layoutCard } from './render/card.js';
import { toAnsi } from './render/format.js';
import { CREDIT_TEXT } from './render/credit.js';
import { colorDepth } from './render/color.js';
import { createVCard } from './vcard.js';
import { runInteractive } from './tui/app.js';
import { buildMenu } from './tui/actions.js';
import { serveMcp } from './mcp/server.js';
import { loadTemplate } from './kit/load.js';
import { TEMPLATE_PACKAGE } from './kit/registry.js';

const HELP = `Usage: npx <card> [options]

Options:
  --lang <code>   Show the card in a specific language
  --card          Print the card without the interactive menu
  --vcard         Print the contact card in vCard format
  --json          Print the card details as JSON
  --no-color      Disable colors
  --mcp           Run as an MCP server for AI assistants (stdio)
  -h, --help      Show this help`;

/** Public, display-only view of the config (what the card already shows). */
const publicProfile = (config) => {
  const { type, name, title, tagline, description, organization, email, phone, website, address, hours, location, links, sections } = config;
  return JSON.parse(JSON.stringify({ type, name, title, tagline, description, organization, email, phone, website, address, hours, location, links, sections }));
};

/**
 * Runs a card from a normalized config.
 * @returns {Promise<number>} process exit code
 */
export async function run(config, { argv = process.argv.slice(2), env = process.env, stdin = process.stdin, stdout = process.stdout, stderr = process.stderr, packageName, contactUrl, note = '' } = {}) {
  let flags;
  try {
    ({ values: flags } = parseArgs({
      args: argv,
      options: {
        lang: { type: 'string' },
        card: { type: 'boolean' },
        vcard: { type: 'boolean' },
        json: { type: 'boolean' },
        'no-color': { type: 'boolean' },
        mcp: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
      strict: true,
    }));
  } catch (error) {
    stderr.write(`${error.message}\n\n${HELP}\n`);
    return 2;
  }

  if (flags.help) return stdout.write(`${HELP}\n`), 0;
  if (flags.mcp) {
    if (!config.mcp) return stderr.write('This card is not shared with AI assistants ("mcp": false).\n'), 1;
    await serveMcp({ pinned: { config, packageName } });
    return 0;
  }
  const lang = detectLanguage(config.language, { flag: flags.lang, env });
  if (flags.json) return stdout.write(`${JSON.stringify(publicProfile(config), null, 2)}\n`), 0;
  if (flags.vcard) return stdout.write(createVCard(config, lang)), 0;

  const depth = flags['no-color'] ? 0 : colorDepth(stdout, env);
  const hasMenu = config.menu.enabled && buildMenu(config, lang, createTranslator(lang, config.strings)).length > 0;
  const interactive = hasMenu && !flags.card && stdin.isTTY && stdout.isTTY && typeof stdin.setRawMode === 'function';
  if (!interactive) {
    // A card hosted on termcard.dev says what Termcard verified about it (`note`), above the credit.
    const verified = note ? `${toAnsi([[{ text: `  ✓ ${note}`, role: 'accent' }]], config.theme, depth)}\n` : '';
    const credit = config.credit ? `${toAnsi([[{ text: `  ${CREDIT_TEXT}`, role: 'faint' }]], config.theme, depth)}\n\n` : verified ? '\n' : '';
    stdout.write(`\n${toAnsi(layoutCard(config, lang, { columns: stdout.columns }), config.theme, depth)}\n\n${verified}${credit}`);
    return 0;
  }
  await runInteractive(config, { lang, depth, stdin, stdout, packageName, contactUrl, note });
  return 0;
}

/** Loads a JSON config file and runs it; prints readable errors instead of stack traces. */
/** npm package name of the card, read from the package.json next to its config. */
function packageNameFor(configFile) {
  try {
    const path = configFile instanceof URL ? fileURLToPath(configFile) : configFile;
    return JSON.parse(readFileSync(join(dirname(path), 'package.json'), 'utf8')).name;
  } catch {
    return undefined;
  }
}

export async function start(configFile, options = {}) {
  const stderr = options.stderr ?? process.stderr;
  try {
    const config = loadConfig(configFile);
    // A card drawn by a template package (Termcard Kit) loads it from the card's own dependencies;
    // if it can't, the card opens with the built-in template.
    if (TEMPLATE_PACKAGE.test(config.template)) {
      const path = configFile instanceof URL ? fileURLToPath(configFile) : configFile;
      await loadTemplate(config.template, dirname(path));
    }
    process.exitCode = await run(config, { packageName: packageNameFor(configFile), ...options });
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
