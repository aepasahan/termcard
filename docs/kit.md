# Termcard Kit

Termcard Kit is the set of building blocks every Termcard card is drawn with: blocks for the name,
contacts, logo and QR code, layout helpers, frames, themes and painters for the terminal, plain text
and HTML. The four built-in templates are made of the same blocks you get.

Use it to:

- **arrange a card without code**, with a [`layout`](configuration.md#layout) in `card.config.json`;
- **write a template**: an npm package that draws cards your way, for your own card or for anyone's.

Everything here is open source (MIT), like the rest of Termcard. The Termcard name and logo are covered
by [TRADEMARKS.md](../TRADEMARKS.md): a template may say it's "for Termcard" and use a
`termcard-template-<name>` package name.

## 1. A layout, no code

Add `layout` to your config and preview it:

```json
{
  "name": "Jane Doe",
  "title": "Product designer",
  "status": "Open to new projects",
  "email": "jane@example.com",
  "website": "https://jane.dev",
  "card": { "border": "heavy", "width": 64 },
  "layout": [
    { "columns": [["name", "role", "status"], ["contacts"]], "gap": 4 },
    "description",
    "location"
  ]
}
```

```bash
npx termcard preview
```

A layout is safe everywhere: it is data, not code, so the web page, termcard.dev and AI assistants
draw it too. The blocks and limits are in [the configuration reference](configuration.md#layout).

## 2. A template package

A template is a small ES module whose default export has a `render` function. Start from the example,
[`examples/templates/termcard-template-neon`](../examples/templates/termcard-template-neon):

```js
export default {
  name: 'neon',
  api: 1,
  render(config, { kit, lang, iconSet, columns }) {
    const ctx = kit.context(config, lang, { iconSet });
    const card = { ...config.card, border: 'double', padding: 3 };
    const head = [...kit.blocks.name(config, card, lang), ...kit.blocks.role(config, ctx)];
    const contacts = kit.blocks.contacts(config, card, ctx);
    return kit.frameCard(kit.stack([head, contacts]), card);
  },
};
```

- `config` is the card's validated config (the same object every renderer gets).
- `kit` is Termcard Kit from the termcard version that draws the card, so a template never needs its
  own copy.
- `render` returns **lines**: arrays of segments `{ text, role }`, where `role` is a theme color:
  `name`, `text`, `muted`, `faint` or `accent`. The painters colour them with the card's theme.
- If `render` throws or returns something else, the card is drawn with its built-in template.
  A broken template never hides a card.

Try it on your card without publishing anything:

```bash
npx termcard preview card.config.json --template ./termcard-template-neon
```

Publish it like any npm package, named `termcard-template-<name>` (or
`@scope/termcard-template-<name>`), with `termcard` as a peer dependency. A card uses it with:

```json
"template": "termcard-template-neon"
```

and the package in the card's `dependencies`; `npm create termcard` adds it for you when the config
names one. `npx yourname` installs it with the card.

### What a template may do

A template **draws**: it turns the config into lines. It runs on the computer of whoever opens the
card, with the same trust as the card itself, so it must not read files, use the network, start
processes or print anything. Templates run only in the terminal. termcard.dev, the web page and the
MCP server never run template code; there, the card uses `classic`, or its `layout`.

## 3. The kit

| | |
|---|---|
| **Text** | `kit.width(text)` (columns, CJK and emoji included), `kit.wrap(text, width)`, `kit.localize(value, lang)`, `kit.upper(text, lang)`, `kit.translator(lang, strings)`, `kit.direction(lang)` |
| **Lines** | `kit.seg(text, role, href)`, `kit.frame(text, role)` (border or padding), `kit.widthOf(line)` |
| **Layout** | `kit.stack(sections)` (a blank line between), `kit.beside(left, right, gap, width)` (or `null` if it doesn't fit), `kit.frameCard(lines, card)` (border, padding, width, band from the card options), `kit.borders` |
| **Blocks** | `kit.context(config, lang)`, then `kit.blocks.logo`, `name`, `role`, `status`, `tagline`, `rule`, `description`, `contacts`, `departments`, `clients`, `location`, `qr(text)` |
| **Output** | `kit.paint.ansi(lines, theme, depth)`, `kit.paint.plain(lines)`, `kit.paint.html(lines)`, `kit.themes` |

In code that isn't a template (a site, a tool):

```js
import { kit, normalizeConfig, layoutCard } from 'termcard/kit';
const config = normalizeConfig(json);
console.log(kit.paint.plain(layoutCard(config, 'en')));
```

`termcard/kit` is browser-safe. `termcard/kit/load` (Node.js) loads a template package from a folder.

## Versions

The kit follows the termcard package's semantic versioning; a template declares the template API it
was written for with `api: 1`. The built-in templates are tested to draw exactly as they did before
Termcard Kit, in every language and at every terminal width.
