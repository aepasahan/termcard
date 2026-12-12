# Configuration reference

A card is a single `card.config.json` file. Only `name` is required; everything
else is optional and has a sensible default. Run `npx termcard validate` to check
a config — every problem is listed with its path.

JSON is the only accepted format on purpose: a config can never execute code.

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "links": ["https://github.com/janedoe"]
}
```

See [`examples/full.json`](../examples/full.json) for a config that uses every option.

### Editor support

Add the schema to get autocompletion and inline errors in VS Code and other editors.
Cards created with `npm create termcard` or by an AI assistant already include it:

```json
{
  "$schema": "https://termcard.dev/schema.json",
  "name": "Jane Doe"
}
```

The schema is generated from Termcard's own validation rules and also ships in the npm package
(`termcard/schema.json`).

## Profile

| Key            | Type               | Notes |
| -------------- | ------------------ | ----- |
| `type`         | `person` `organization` | Default `person`. See [Organizations](#organizations). |
| `name`         | string             | **Required.** At most 80 characters. |
| `title`        | localized string   | Role, shown under the name. |
| `tagline`      | localized string   | Company, handle or slogan, shown in the accent color. |
| `description`  | localized string   | A few sentences about you, up to 280 characters. Wrapped to the card width. |
| `status`       | localized string   | What you're open to right now, up to 60 characters: *Open to new projects*, *Hiring designers*, *Back in January*. Shown under your name with a dot in the accent color. An organization with [open roles](#jobs) shows *We're hiring* unless this is set (`false` hides it). |
| `organization` | string             | The company you work for. Shown after your title, as on a printed card (*Designer · Acme*), and saved in the vCard. |
| `email`        | string             | Enables the *Get in touch* and *Copy email* actions. Characters that would change a `mailto:` link (`? & # % /`) are not allowed. |
| `phone`        | string             | Digits, spaces and `+ ( ) - .` only. |
| `website`      | URL                | `https://` or `http://`. |
| `address`      | localized string   | Street address, up to 120 characters. Saved in the vCard. On a person's card it is a row (long ones wrap); organizations show it from the menu. |
| `hours`        | localized string   | Opening or office hours, e.g. `"Mon–Fri 09:00–18:00"`. |
| `location`     | localized string   | Shown at the bottom of the card. |
| `links`        | array              | URLs, or `{ "url", "label"?, "id"?, "icon"? }`. |
| `logo`         | text or array      | Small text art at the top of the card. See [Logo](#logo). |
| `sections`     | array              | Lists the menu opens. See [Sections](#sections). |

A **localized string** is either plain text or an object keyed by language:
`{ "en": "Designer", "tr": "Tasarımcı" }`. Missing languages fall back to English,
then to the first entry.

**Links** for well-known services (LinkedIn, GitHub, X, Instagram, Behance,
Dribbble, YouTube, Medium, Bluesky, and more) get their label and `id`
automatically. Other links use the domain; set `label` to change it. The `id` is
how you refer to the link in `card.fields` and `menu.items`.

Text is limited to 120 characters per field (280 for `description`). Control characters and
text-direction overrides are removed automatically.

## Organizations

```json
{ "type": "organization", "name": "Acme Labs", "address": "Main St 1, Berlin", "hours": "Mon–Fri 9–18" }
```

A card can introduce a company, studio, team or project instead of a person:

- The name reads as one unit: it is not split over two lines or letter-spaced (set
  `card.nameStyle` to bring that back).
- *Save contact* creates a company card in the address book (`ORG`, a work address and phone).
- The card shows how to reach the organization: website, email and phone. Everything else is
  in the menu, so the card stays small and the menu does not repeat it:
  - *Address and hours* (or *View address*) shows the address, or just the location, and the
    opening hours, with *Open in maps* and *Copy address*. Its hint shows the short location.
  - Profile links sit behind one *Profiles and links* entry (`"menu": { "links": "inline" }`
    lists them one by one again).
- The default menu is *Get in touch*, *Save contact*, the **QR codes**, the organization's
  sections, *Address and hours*, *Profiles and links*, the language picker and *Exit*.
  Copying the email or phone and opening the website are left out: the card already shows
  them as links. Add them back with `menu.items`.
- Want something on the card anyway? List it in `card.fields`, e.g. `["website", "email", "hours"]`.
- The web page from `termcard build` has no menu, so it shows all of an organization's fields
  unless `card.fields` is set.

See [examples/organization.json](../examples/organization.json), and
[examples/company.json](../examples/company.json) for a card with every business field below.

### `cta`

```json
"cta": { "label": "Book a demo", "url": "https://example.com/demo", "hint": "Pick a 20-minute slot." }
```

The one thing you want visitors to do. It is the first menu entry, marked with `»` (with
`symbols` icons) and highlighted in the accent color, and opens `url` in the browser. `label`
(up to 30 characters) and `hint` (up to 120, shown under the menu) can be localized. It is added
to the front of a custom `menu.items` too; list `"cta"` to put it somewhere else. The web page
shows it as a link under the card.

### `contacts`

```json
"contacts": [
  { "label": "Sales", "email": "sales@example.com" },
  { "label": "Support", "phone": "+49 30 1234 5678" },
  { "label": "Press", "url": "https://example.com/press" }
]
```

Up to 4 contacts by department, each with a `label` (up to 20 characters, localizable) and an
`email`, `phone` or `url`. The card shows them under its own contacts, or beside them in two
columns with the `company` template; *Save contact* adds them to the vCard with their labels.

### `clients`

```json
"clients": ["Globex", "Initech", "Umbrella"]
```

Up to 8 names (30 characters each) for a *Trusted by* line at the bottom of the card. Only list
clients and partners you may name publicly.

### `jobs`

```json
"jobs": [
  {
    "title": "Senior Backend Engineer",
    "location": "Berlin",
    "remote": "hybrid",
    "type": "full-time",
    "salary": "€85–105k",
    "description": "Own the pipeline runtime: scheduling, retries and storage.",
    "url": "https://example.com/jobs/backend",
    "email": "jobs@example.com",
    "posted": "2026-12-01"
  },
  "Design Intern"
]
```

Up to 12 open roles. Only `title` is required (a plain string is just a title).

| Key           | |
| ------------- | --- |
| `title`       | Up to 60 characters, localizable. |
| `location`    | Up to 40 characters, localizable. |
| `remote`      | `remote`, `hybrid` or `onsite`. |
| `type`        | `full-time`, `part-time`, `contract` or `internship`. |
| `salary`      | Free text, up to 30 characters: `€85–105k`, `$60/h`. |
| `description` | Up to 400 characters, localizable. |
| `url`         | The application page. |
| `email`       | Where to ask about the role; defaults to the card's `email`. |
| `posted`      | `YYYY-MM-DD`, shown as *Posted 2 days ago* in the visitor's language. |

With open roles:

- The menu gets *Open roles (n)*: a list with the title, location and salary in aligned columns.
  Choosing a role shows its type, location, date, salary and description, with *Apply now*,
  *Email the hiring manager* (subject: the role's title) and *Copy the link*. It is added to a
  custom `menu.items` too, before the language picker.
- An organization's card says **● We're hiring** under its name, unless you set your own
  `status`. `"status": false` turns it off.
- The web page from `termcard build` lists the roles and adds schema.org `JobPosting` data for
  search engines, plus `Organization` data with the department contacts.
- AI assistants find them with the `list_open_roles` tool ([MCP](mcp.md)).

### A full organization card

```json
{
  "type": "organization",
  "template": "company",
  "name": "Northwind Labs",
  "logo": ["█▄  █ █   █", "█ ▀▄█ █ █ █", "█   █  ▀ ▀ "],
  "title": "Developer tools for data teams",
  "tagline": "Ship pipelines, not glue code.",
  "email": "hello@example.com",
  "phone": "+49 30 9876 5432",
  "website": "https://example.com",
  "cta": { "label": "Book a demo", "url": "https://example.com/demo" },
  "contacts": [
    { "label": "Sales", "email": "sales@example.com" },
    { "label": "Support", "email": "support@example.com" }
  ],
  "clients": ["Globex", "Initech", "Umbrella", "Hooli"],
  "jobs": [
    { "title": "Senior Backend Engineer", "location": "Berlin", "remote": "hybrid", "type": "full-time",
      "salary": "€85–105k", "url": "https://example.com/jobs/backend", "posted": "2026-12-01" }
  ],
  "theme": "thaw",
  "icons": "symbols"
}
```

```
  ╭──────────────────────────────────────────────────────────────────╮
  │▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀│
  │                                                                  │
  │   █▄  █ █   █    Northwind Labs                                  │
  │   █ ▀▄█ █ █ █    Developer tools for data teams                  │
  │   █   █  ▀ ▀     ● We're hiring                                  │
  │                                                                  │
  │                  Ship pipelines, not glue code.                  │
  │                                                                  │
  │   ⌂ Web    example.com          Sales    sales@example.com       │
  │   ✉ Email  hello@example.com    Support  support@example.com     │
  │   ☎ Phone  +49 30 9876 5432                                      │
  │                                                                  │
  │   Trusted by  Globex · Initech · Umbrella · Hooli                │
  │                                                                  │
  ╰──────────────────────────────────────────────────────────────────╯
```

## Logo

```json
"logo": ["▄▀▀▀▀ █", "█     █", "▀▄▄▄▄ █▄▄▄▄"]
```

Up to 8 lines, 40 columns wide, shown above the name in the accent color. Leading spaces are
kept so the art stays aligned. A single string with line breaks works too.

## Sections

```json
"sections": [
  {
    "title": { "en": "Services", "tr": "Hizmetler" },
    "items": [
      { "label": "Web platforms", "description": "Fast, multilingual websites.", "url": "https://example.com/web" },
      "Consulting"
    ]
  }
]
```

Each section becomes a menu entry that opens its list; an entry shows its `description` when
selected and opens its `url`, if it has one. Use them for products, services, projects, talks,
publications or open roles. Up to 6 sections of 12 entries; titles up to 40 characters, labels
60 and descriptions 120, all localizable. Give a section its own menu symbol with `"icon"`.

## Languages

```json
"language": { "default": "auto", "available": ["en", "tr"] }
```

- `available` — languages the card supports. 32 are built in:
  `en` English, `zh` Chinese (Simplified), `zh-hant` Chinese (Traditional), `hi` Hindi,
  `es` Spanish, `ar` Arabic, `fr` French, `bn` Bengali, `pt` Portuguese, `ru` Russian,
  `id` Indonesian, `ur` Urdu, `de` German, `ja` Japanese, `tr` Turkish, `vi` Vietnamese,
  `ko` Korean, `fa` Persian, `it` Italian, `ta` Tamil, `ms` Malay, `th` Thai, `sw` Swahili, `fil` Filipino,
  `pl` Polish, `uk` Ukrainian, `ro` Romanian, `nl` Dutch, `el` Greek, `hu` Hungarian,
  `cs` Czech, `he` Hebrew.
- `default` — `"auto"` (detect) or a language code that is always used.

`"language": "de"` is shorthand for a card that exists in German only.

With `"auto"`, the language is chosen from: the `--lang` flag, the
`TERMCARD_LANG` environment variable, the system locale (`LC_ALL`,
`LC_MESSAGES`, `LANG`, `LANGUAGE`, then the OS locale), and finally English.
Taiwan, Hong Kong and Macau locales (`zh_TW` and others) get Traditional Chinese when the card
has it, and Simplified Chinese otherwise.
When more than one language is available, visitors can switch from the menu.

### Custom text and new languages

Every interface text can be overridden per language under `strings`. The keys are
listed in [`packages/termcard/src/i18n/locales/en.js`](../packages/termcard/src/i18n/locales/en.js).

```json
"strings": {
  "en": { "action.contact": "Start a project" },
  "ja": { "meta.name": "日本語", "action.exit": "終了" }
}
```

A language that is not built in can be added to `available` once it has an entry
under `strings`; untranslated keys fall back to English.

### Right-to-left languages

Arabic, Urdu, Persian and Hebrew are written right to left; custom languages can declare this with
`"meta.dir": "rtl"` in their `strings`. Terminals that support bidirectional text (for
example macOS Terminal and iTerm2) display these lines correctly; the web page sets the
page direction automatically. Names in scripts without capital letters — Arabic,
Devanagari, Tamil, Chinese, Korean, Thai and others — are never letter-spaced, so their letters stay joined.

## Look

### `template`

| Template  | Description |
| --------- | ----------- |
| `classic` | Default. Letter-spaced name on two lines, generous spacing, location on the right. |
| `compact` | Name on one line, tighter spacing. Good for long names. |
| `minimal` | No frame and no labels. |
| `company` | For organizations: a wide card (66 columns inside the frame) with a band in the accent color, the logo on the left and the name, role, status and tagline on the right, and department contacts in two columns. On a terminal narrower than the card it falls back to the stacked layout. |

`template` can also name a **template package** made with [Termcard Kit](kit.md): an npm package
called `termcard-template-<name>` (or `@scope/termcard-template-<name>`), listed in the card's
`dependencies`. `npx termcard preview --template <package or path>` tries one without publishing.
Where a template package can't run (the web page, termcard.dev, AI assistants), the card is drawn with
`classic`.

```json
"template": "termcard-template-neon"
```

### `layout`

Arrange the card yourself, without code: a list of sections made of [Termcard Kit](kit.md) blocks.
A blank line separates sections. A section is a block, a list of blocks shown one under the other, or
`{ "columns": [[…], […]], "gap": 4 }` for two or three columns side by side; columns stack on a
terminal too narrow for them. The frame (border, padding, width, spacing, band, labels, name style)
still comes from [`card`](#card). A layout works everywhere a card is drawn: the terminal, the web
page, termcard.dev and AI assistants' previews.

```json
"layout": [
  { "columns": [["logo"], ["name", "role", "status", "tagline"]], "gap": 4 },
  "description",
  { "columns": [["contacts"], ["departments"]] },
  "clients",
  "location"
]
```

Blocks: `logo`, `name`, `role`, `status`, `tagline`, `rule`, `description`, `contacts`,
`departments`, `clients`, `location`. Up to 12 sections, 8 blocks per list, 3 columns and a gap of
1 to 8 columns.

### `theme`

Eight themes named after the seasons and the turns between them:

| Theme       | Season                     | Accent    |
| ----------- | -------------------------- | --------- |
| `thaw`      | late winter → spring       | `#5fafaf` |
| `bloom`     | spring                     | `#87af5f` |
| `blossom`   | spring → summer            | `#d787af` |
| `solstice`  | summer — **default**       | `#d7af5f` |
| `ember`     | summer → autumn            | `#d7875f` |
| `harvest`   | autumn                     | `#af875f` |
| `frost`     | autumn → winter            | `#87afd7` |
| `midwinter` | winter                     | `#8787af` |

Only the accent changes between themes. Main text uses the terminal's own color and
the grays are mid-tones, so every theme stays readable on dark **and** light terminal
backgrounds. Accents are exact xterm-256 colors, so they look the same everywhere.

Start from a theme and override any role (`accent`, `text`, `muted`, `faint`) with a
hex color, or `"default"` for the terminal's own color:

```json
"theme": { "preset": "frost", "accent": "#ff8700" }
```

Give the card a background of its own with `background`. It fills the box from border
to border, in the terminal and on the web page. When `text` is `"default"`, a readable
text color is picked for you:

```json
"theme": { "preset": "solstice", "background": "#1d1b16" }
```

Two colors make a left-to-right gradient:

```json
"theme": { "preset": "frost", "background": ["#1d2433", "#2e1d33"] }
```

Terminals without 24-bit color get the closest of the 256 standard colors. `NO_COLOR`
is respected.

### `icons`

| Value     | |
| --------- | --- |
| `none`    | Default. Text only. |
| `symbols` | Simple symbols every terminal font has: ✉ ⌂ ☎ ◎ ↗ |
| `emoji`   | Colorful emoji, best on macOS and modern terminals. |
| `nerd`    | Brand icons (GitHub, LinkedIn, X …). Visitors need a [Nerd Font](https://www.nerdfonts.com); the web page falls back to `symbols`. |

Icons appear before the contact rows, the location and menu entries. Any link can set
its own: `{ "url": "https://example.com", "icon": "★" }`.

### `card`

Set `"card": false` to hide the card and show only the menu, with a one-line header
(name, tagline, description). When the menu cannot be shown — output piped to a file,
or `--card` — the details are printed in the `minimal` layout instead.

Otherwise, every option below overrides the template's value.

| Key             | Values | |
| --------------- | ------ | --- |
| `fields`        | array of field ids | What the card shows, in order: `website`, `email`, `phone`, link ids, `location`. Defaults to everything you filled in. |
| `border`        | `rounded` `square` `double` `heavy` `none` | |
| `nameStyle`     | `spaced` `uppercase` `plain` | `spaced` is uppercase with a space between letters. |
| `letterSpacing` | 0–3 | Spaces between the letters of your name, with any `nameStyle` (`spaced`: 1, others: 0). |
| `splitName`     | boolean | Last name on its own line. |
| `spacing`       | `relaxed` `compact` | |
| `accentRule`    | boolean | Short accent line under the tagline (shown only when there is a tagline). |
| `band`          | boolean | A band in the accent color across the top of the card (on in `company`). |
| `labels`        | boolean | Show `Email`, `GitHub` … before values. |
| `locationAlign` | `left` `right` | |
| `padding`       | 0–8 | Spaces inside the frame. |
| `width`         | `"auto"` or 20–120 | Minimum outer width. |

## Menu

```json
"menu": { "items": ["contact", "save", "qr", "links", "sections", "language", "exit"] }
```

That list is a person's default: the card already shows the website and email as links, so the
menu offers what the card can't (write, save the contact, scan it as a QR code, open the profiles).
Bring back *Visit website* or *Copy email* by listing `website` or `copy-email`. Items without the data they need (for example `contact`
without an `email`) are skipped; if nothing is left, the card is printed without a
menu. Set `"menu": false` to always print the card only.

| Item          | Action |
| ------------- | ------ |
| `cta`         | The call to action (see [`cta`](#cta)): first, highlighted. |
| `contact`     | Opens a new email draft. |
| `save`        | Opens the contact card (vCard) in the address book. |
| `website`     | Opens the website. |
| `links`       | The profile links: one entry each, or one *Profiles and links* entry (see `links` below). |
| `link:<id>`   | A single link, e.g. `link:github`. |
| `copy-email`  | Copies the email address. |
| `copy-phone`  | Copies the phone number. |
| `sections`    | One entry per section, each opening its list. |
| `jobs`        | *Open roles (n)*: the [open roles](#jobs) and how to apply. |
| `qr`          | QR codes to scan with a phone: one saves the contact, one opens the website; the visitor picks. A published card's contact code opens its page on termcard.dev (`termcard.dev/c/<name>`) with an *Add to contacts* button, so it stays as small as the website code; a card without an npm name puts the vCard in the code (shortened to name, phone, email and website when it is too long). In the default menu. |
| `address`     | Shows the address (or the location) and the opening hours, with *Open in maps* (Google Maps, in the browser) and *Copy address*. Default for organizations. |
| `language`    | Language picker (only with 2+ languages). |
| `exit`        | Closes the card. |
| `{ "label", "url", "hint"?, "icon"? }` | Custom entry that opens a URL. `label` and `hint` can be localized. |

Pick your own symbol for any built-in entry with `icons` (it overrides the icon set):

```json
"menu": { "icons": { "contact": "✦", "save": "★", "exit": "←" } }
```

Links take theirs from the link itself: `{ "url": "https://example.com", "icon": "★" }`.

`links` decides how profile links appear: `"auto"` (the default for people) gives one or two
profiles their own entries and puts three or more behind one *Profiles and links* entry;
`"inline"` always gives each its own entry; `"list"` always uses the one entry (the default for
organizations). A single link always gets its own entry.

```json
"menu": { "links": "list" }
```

## AI assistants

```json
"mcp": true
```

Cards can be read by AI assistants through Termcard's MCP server (see [mcp.md](mcp.md)).
This is on by default and shares only what the card already shows. Set `"mcp": false` to
opt out.

## Credit

```json
"credit": true
```

Shows a small "Made with Termcard · termcard.dev" line under the card, in the terminal and on
the web page. Cards created with `npm create termcard`, the builder or an AI assistant start
with it on; set `"credit": false` (or remove it) to hide it. Thank you for leaving it on: it is
how other people find Termcard.

## Command-line flags

Everyone running your card can use:

| Flag            | |
| --------------- | --- |
| `--lang <code>` | Show a specific language. |
| `--card`        | Print the card without the menu (also automatic when output is piped). |
| `--vcard`       | Print the vCard. |
| `--json`        | Print the card details as JSON. |
| `--no-color`    | Disable colors. |
| `--mcp`         | Run the card as an MCP server for AI assistants. |

## Beyond the terminal

`npx termcard build` (or `npm run build` in your card package) writes to `dist/`:

| File | |
| ---- | --- |
| `card.<lang>.ansi` / `card.<lang>.txt` | The card with / without colors. |
| `contact.<lang>.vcf` | vCard per language. |
| `index.html` | A self-contained web version with a language switcher. |
| `integrations/*.js` | Snippets for Cloudflare Workers, Next.js/Vercel and Netlify that make `curl yourdomain.com` print the card. |

This is an optional tool for card owners — visitors never see it, and by default nothing
from `dist/` is published. The curl integrations read the text files from your published
npm package through jsDelivr, so your site picks up new card versions without being
redeployed. To use them, add `"dist"` to `files` and `"prepublishOnly": "termcard build"`
to `scripts` in your card's `package.json`.

For safety, `build` only replaces a folder it created itself (marked with a
`.termcard-build` file); it refuses to write into any other non-empty folder.
