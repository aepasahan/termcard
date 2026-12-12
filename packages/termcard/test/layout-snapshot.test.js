// Every built-in template must draw exactly what it drew before Termcard Kit: the layout of each example
// card, in each of its languages, at several terminal widths, in each template, with and without the card
// frame, is compared with a stored hash. Regenerate (only for an intended change): UPDATE_SNAPSHOTS=1 node --test test/layout-snapshot.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { normalizeConfig } from '../src/config/schema.js';
import { layoutCard, layoutHeader } from '../src/render/card.js';
import { toAnsi, toHtml, toPlain } from '../src/render/format.js';
import { DEMO_CARD } from '../src/demo.js';

const FILE = new URL('./fixtures/layout-snapshots.json', import.meta.url);
const EXAMPLES = new URL('../../../examples/', import.meta.url);

function cases() {
  const raws = { demo: DEMO_CARD };
  for (const f of readdirSync(EXAMPLES).filter((f) => f.endsWith('.json'))) raws[f.replace('.json', '')] = JSON.parse(readFileSync(new URL(f, EXAMPLES), 'utf8'));
  const out = {};
  for (const [name, raw] of Object.entries(raws)) {
    for (const template of ['classic', 'compact', 'minimal', 'company']) {
      for (const variant of ['plain', 'nocard', 'icons']) {
        const r = { ...raw, template };
        if (variant === 'nocard') r.card = false;
        if (variant === 'icons') r.icons = 'none';
        let config;
        try { config = normalizeConfig(r); } catch { continue; }
        for (const lang of config.language.available) {
          for (const columns of [undefined, 50, 80, 140]) {
            const lines = layoutCard(config, lang, { columns });
            const key = `${name}|${template}|${variant}|${lang}|${columns ?? '-'}`;
            const payload = JSON.stringify([lines, toPlain(lines), toAnsi(lines, config.theme, 256), toHtml(lines), layoutHeader(config, lang)]);
            out[key] = createHash('sha256').update(payload).digest('hex').slice(0, 16);
          }
        }
      }
    }
  }
  return out;
}

test('built-in templates draw exactly as before', () => {
  const now = cases();
  if (process.env.UPDATE_SNAPSHOTS) writeFileSync(FILE, `${JSON.stringify(now, null, 1)}\n`);
  const stored = JSON.parse(readFileSync(FILE, 'utf8'));
  assert.ok(Object.keys(stored).length > 200, 'enough cases');
  const changed = Object.keys(stored).filter((k) => stored[k] !== now[k]);
  assert.deepEqual(changed, [], `${changed.length} layouts changed`);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(stored).sort());
});
