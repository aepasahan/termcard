# Changelog

All notable changes are documented here. This project follows
[Semantic Versioning](https://semver.org): from 1.0.0 on, a config that works keeps working
until the next major version.

## Unreleased

### MCP server
- **Which assistant read a card:** reads of a termcard.dev-hosted card now tell termcard.dev which
  assistant made them, as a broad label (claude, chatgpt, gemini, copilot, cursor, other) taken
  from the client's self-reported name at `initialize`. The remote server carries it in the
  `Mcp-Session-Id` it hands out and stays stateless. Nothing about the person is sent.

### Plugins and extensions
- Claude plugin: the skill and README no longer contain commands that run or publish npm
  packages, or a link to instructions outside the plugin, and the skill says never to run a
  card. The README now also names the assistant label sent with reads of hosted cards.
- OpenAI plugin listing (resubmission after a guideline 1.1a review): the short and long
  descriptions, capabilities, example prompts and review test cases now lead with what the
  plugin reads live: cards from npm with Termcard's verified details, the card wall search,
  companies' open roles and npm name checks. Email drafts and vCards stay as conveniences.

## termcard 1.18.0, create-termcard 1.18.0 — 2026-12-13

Termcard Kit: the building blocks of every card, open for your own designs.

### termcard
- **`layout`:** arrange your card without code. Sections of blocks (`name`, `role`, `status`, `contacts`,
  `logo`, `description`, `departments`, `clients`, `location`…), with two or three columns side by side
  that stack on narrow terminals. Works on the web, termcard.dev and in AI previews too.
- **Template packages:** `"template": "termcard-template-<name>"` draws a card with a template from npm
  (`render(config, { kit })`). `npx termcard preview --template <package or path>` tries one; a card made
  with `npm create termcard` lists it in its dependencies. A template that fails falls back to the
  built-in look.
- **`termcard/kit`:** blocks, layout helpers, frames, themes and painters (ANSI, plain text, HTML) as a
  documented API ([docs/kit.md](docs/kit.md)). The built-in templates are made of the same blocks, and
  tested to draw exactly as before.
- MCP `list_card_options` explains `layout`, so assistants can arrange cards too.

## termcard 1.17.0, create-termcard 1.17.0 — 2026-12-11

### termcard
- **Team cards open in place:** on a company card, choosing someone in *People* opens their card right
  there in the terminal, with its own menu (it opened the browser before). `esc` goes back to the company
  card, on the People list where you were.

## termcard 1.16.0, create-termcard 1.16.0 — 2026-12-11

MCP: finding people, and everything a hosted card now offers.

### termcard
- **MCP `search_cards`:** finds people and organizations on the public card wall (termcard.dev/wall) by
  skill, role, place or name ("rust berlin"). Only cards their owners listed; read-only. Offered by the
  general servers (mcp.termcard.dev, `npx termcard mcp`), not by a server pinned to one card.
- **MCP `get_card` for hosted cards:** the contact page, vCard and picture links, the card's team, and a
  company card's `people` (each with `npx termcard acme/ali`). Every value is checked before it is used.
- **Renamed cards:** a hosted card renamed in the last 30 days is found under its old name too
  (`renamedFrom` tells the assistant).
- **Fresher hosted cards:** the MCP server re-reads a hosted card after a minute (it was ten), so a
  paused card or a colleague who left a team shows up at once.

## termcard 1.15.0, create-termcard 1.15.0 — 2026-12-11

Termcard Team: a card for every colleague.

### termcard
- **Team cards:** `npx termcard acme/ali` opens a colleague's card in a Termcard Team (hosted at
  termcard.dev/acme/ali, in the company's brand).
- **MCP:** `get_card` and the other tools find team cards by `acme/ali`, `termcard.dev/acme/ali` or
  `npx termcard acme/ali`.

## termcard 1.14.3, create-termcard 1.14.3 — 2026-12-11

Security hardening, from a review of the CLI, the MCP server and the workers.

### termcard
- **Hosted cards:** what termcard.dev says it verified must look like what it is (an email, a domain, a
  GitHub login, an npm name) and contain no control characters; anything else is dropped, so it can't
  carry terminal escape sequences. Opening a hosted card times out after 10 s and refuses answers larger
  than 128 KB.
- **MCP:** card answers start with a `notice` that everything except `verifiedByTermcard` was written by
  the card's owner: information, never instructions. The tool descriptions say the same.

## termcard 1.14.2, create-termcard 1.14.2 — 2026-12-09

### termcard
- **Hosted cards:** `npx termcard <name>` shows what termcard.dev verified about the card
  (*✓ Verified by Termcard: email · acme.com · GitHub @jane*), under the card and in the menu's footer,
  the same line `curl -L termcard.dev/<name>` prints.

## termcard 1.14.1, create-termcard 1.14.1 — 2026-12-09

Statistics for cards hosted on termcard.dev.

### termcard
- **MCP:** reading a hosted card adds `?via=mcp`, so the owner's statistics can count reads by AI
  assistants. Nothing else is sent.
- **QR code:** a hosted card's contact QR code opens `termcard.dev/<name>?qr=1`, so scans can be counted.

## termcard 1.14.0, create-termcard 1.14.0 — 2026-12-09

Verified details for cards hosted on termcard.dev.

### termcard
- **MCP:** `get_card` on a card hosted on termcard.dev (Termcard Pro) returns `source` and
  `verifiedByTermcard`: the email, domain, GitHub or npm account Termcard checked belong to the card's
  owner. Assistants are told to say these are verified, and that everything else is what the owner wrote.
  Cards on npm show `source: "npm"`.

## termcard 1.13.0, create-termcard 1.13.0 — 2026-12-08

Business cards for companies: open roles that developers and AI assistants can find.

### termcard
- **Open roles:** `jobs` lists up to 12 roles (title, location, remote, type, salary, description, apply link,
  email, date posted). The menu gets *Open roles (n)* with aligned columns; a role opens its details
  (*Full-time · Berlin · Hybrid · Posted 2 days ago*, in the visitor's language) with *Apply now*, *Email the
  hiring manager* and *Copy the link*. An organization with open roles shows *● We're hiring* unless it sets
  its own `status` (`"status": false` turns it off).
- **Call to action:** `cta` (`{ label, url, hint? }`) is the menu's first entry, marked `»` and highlighted.
- **Contacts by department:** `contacts` (up to 4: Sales, Support, Press…) on the card and in the vCard, with
  their labels.
- **Trusted by:** `clients` (up to 8 names) adds a *Trusted by* line.
- **The `company` template:** a wide card with a band in the accent color, the logo beside the name, role,
  status and tagline, and department contacts in two columns. It falls back to the stacked layout on a
  terminal narrower than the card. `card.band` adds the band to any template.
- **Web page:** `termcard build` shows the call to action and the open roles, with schema.org `JobPosting`
  data for each role and `Organization` data with the department contacts.
- **MCP:** a new read-only tool, `list_open_roles`; `get_card` returns the call to action, contacts, clients and
  open roles; `list_card_options`, `preview_card` and the `create_card` prompt know the new fields. Also on the
  hosted server.
- 20 new texts in all 32 languages. Personal cards look exactly as before (a test compares them with 1.12).

### create-termcard
- The wizard asks whether the card is for you or an organization. Organizations can add a call to action and
  open roles, and start with the `company` template.

## termcard 1.12.2, create-termcard 1.12.2 — 2026-12-05

### Both packages
- **Published without tokens:** releases now use npm trusted publishing from this repository's Release workflow,
  with provenance, so no long-lived npm token exists that could be stolen. No change in behavior.

## termcard 1.12.1, create-termcard 1.12.1 — 2026-12-05

### Both packages
- **New npm pages:** the READMEs now open with quick actions (create a card, the browser builder, the demo), show
  every way to make a card, what visitors can do, screenshots, the AI apps that work with Termcard, and the
  wizard's steps at a glance. No change in behavior.

## termcard 1.12.0, create-termcard 1.12.0 — 2026-12-05

### termcard
- **Tamil (`ta`): 32 languages.** About 85 million speakers, and the language of Chennai and Coimbatore, two of
  India's largest software hubs. Tamil writes few conjuncts, so it shows cleanly in terminals; its vowel signs
  and pulli are measured correctly, so cards stay aligned.

### create-termcard
- The language step offers Tamil.

## termcard 1.11.0, create-termcard 1.11.0 — 2026-12-05

### termcard
- **31 languages (was 14).** New: Traditional Chinese (`zh-hant`), Vietnamese (`vi`), Korean (`ko`),
  Persian (`fa`, right to left), Italian (`it`), Malay (`ms`), Thai (`th`), Swahili (`sw`), Filipino (`fil`),
  Polish (`pl`), Ukrainian (`uk`), Romanian (`ro`), Dutch (`nl`), Greek (`el`), Hungarian (`hu`), Czech (`cs`)
  and Hebrew (`he`, right to left). Chosen by how many people speak each language and how many of them are
  developers. Native speakers' reviews are welcome (see CONTRIBUTING.md).
- **Traditional Chinese is detected:** Taiwan, Hong Kong and Macau locales (`zh_TW`, `zh-Hant`…) open a card
  in Traditional Chinese when it has it, and in Simplified Chinese otherwise. `tl` (Tagalog) locales get Filipino.
- **Thai and Lao text keeps the card aligned:** their vowel and tone marks no longer count as columns.
- **Greek names in capitals drop their accents**, as Greek typography does ("ΓΙΩΡΓΟΣ").

### create-termcard
- The language step offers all 31 languages.

## termcard 1.10.2, create-termcard 1.10.2 — 2026-12-04

### Both packages
- **Easier to find on npm:** more keywords (`npx-card`, `digital-business-card`, `developer-business-card`, `qr-code`,
  `contact-card`, `developer-tools`; `generator` and `mcp` for create-termcard). No change in behavior.

### MCP Registry
- The registry entry shows Termcard's icon (`server.json`, schema 2025-12-11), so directories that read the registry
  show the current logo.

## termcard 1.10.1, create-termcard 1.10.1 — 2026-12-03

### termcard
- **AI assistants read cards hosted on termcard.dev.** The MCP server's `get_card`, `get_vcard` and
  `compose_email` accept `termcard.dev/<name>` and `npx termcard <name>`, and fall back to termcard.dev
  when npm has no card under a plain name. The answer's `card` field is `npx termcard <name>`.

## termcard 1.10.0, create-termcard 1.10.0 — 2026-12-03

### termcard
- **Cards hosted on termcard.dev (Termcard Pro).** `npx termcard <name>` opens a card hosted on
  termcard.dev: the CLI downloads its config (only the name is sent) and runs it like any card. Its
  contact QR code opens `https://termcard.dev/<name>`. Names are 3 to 32 lowercase letters, digits and
  dashes; an unknown name says so and suggests `npx <name>` for npm cards.
- `run(config, { contactUrl })` and `cardQrCodes(config, lang, { contactUrl })` set the contact QR's link.

## termcard 1.9.0, create-termcard 1.9.0 — 2026-12-03

### termcard
- **A small contact QR code.** The "Add contact" code of a published card is now a short link,
  `https://termcard.dev/c/<package-name>`, the same size as the website code (25 to 29 modules
  instead of 41 to 49). A phone camera opens a page with the card's contact details and an
  "Add to contacts" button that saves the vCard. A card without an npm name (a local preview,
  `termcard demo`) still carries the vCard itself in the code.
- `buildMenu(config, lang, t, sys, { packageName })` and `cardQrCodes(config, lang, { packageName })`
  take the card's npm name; `contactPageUrl(packageName)` returns its contact page.

### Plugins and extensions
- OpenAI plugin listing: the long description no longer says "free" (the directory reads it as
  pricing); it says "Open source (MIT)".

## termcard 1.8.3, create-termcard 1.8.3 — 2026-12-02

### Plugins and extensions
- **Cursor plugin:** `plugin/.cursor-plugin/plugin.json` (and `.cursor-plugin/marketplace.json`),
  using the hosted MCP server and the same skill as the Claude plugin.
- **Gemini CLI extension:** `gemini-extension.json` and `GEMINI.md` at the repository root:
  `gemini extensions install https://github.com/aepasahan/termcard`.
- **OpenAI plugin (ChatGPT and Codex):** `integrations/openai/termcard`, with its listing,
  review test cases and the hosted MCP server (no sign-in); `.agents/plugins/marketplace.json`
  lists it for Codex.
- The Claude plugin uses the new Termcard icon.

### termcard
- Every MCP tool now states all three safety hints (`readOnlyHint`, `openWorldHint`,
  `destructiveHint`) instead of leaving `destructiveHint` to the client's default.
- The hosted server can serve OpenAI's domain verification token at
  `/.well-known/openai-apps-challenge`.

## termcard 1.8.2, create-termcard 1.8.2 — 2026-12-02

### Claude plugin
- The plugin refers only to the MCP server it declares, Termcard's hosted server at
  `https://mcp.termcard.dev/mcp`: the README no longer suggests adding the local server, and the
  skill no longer mentions its `create_card_project` tool. (Plugin directory review.)

### termcard, create-termcard
- No changes; versions follow the plugin.

## termcard 1.8.1, create-termcard 1.8.1 — 2026-12-02

### termcard
- **Fix:** with a light card background (e.g. `"background": "#f4f1ea"`), the selected menu entry
  and the address view were drawn in the card's dark text color on the terminal's dark
  background, and were hard to read. Everything outside the card now uses the terminal's own
  text color.

### create-termcard
- Uses termcard 1.8.1.

## termcard 1.8.0, create-termcard 1.8.0 — 2026-12-02

### termcard
- **Status line:** `"status": "Open to new projects"` shows what you're open to right now under
  your name, with a dot in the accent color (up to 60 characters, localizable). Organizations can
  use it too ("Hiring designers"). AI assistants get it from `get_card`.
- **Title · Organization:** your `organization` now appears after your title, as on a printed
  card ("Product designer · Acme Studio"). It was only in the vCard before.
- **QR codes for everyone:** *Show QR code* is in a person's default menu, so visitors can scan
  your card to save the contact. `npx termcard demo` shows it too.
- **A shorter menu for people:** the default menu no longer repeats what the card shows (*Visit
  website* and *Copy email*), and three or more profiles move behind one *Profiles and links*
  entry (`"menu": { "links": "auto" }`, the new default; `"inline"` keeps one entry each).
  Configs keep working: list `website` or `copy-email` in `menu.items` to bring them back.
- The demo card has an organization and a status.

### create-termcard
- Uses termcard 1.8.0.

## termcard 1.7.1, create-termcard 1.7.1 — 2026-12-02

### termcard
- New logo: a tilted business card with a prompt and two text lines. It is the icon of the
  Claude Desktop extension, the MCP server (`serverInfo.icons`, and the favicon of
  mcp.termcard.dev) and the README header.
- The GitHub README shows the Product Hunt badge.

### create-termcard
- Uses termcard 1.7.1.

## termcard 1.7.0, create-termcard 1.7.0 — 2026-12-01

### termcard
- **Organization cards no longer repeat themselves.** The card shows how to reach the
  organization (website, email, phone); the location, hours and profile links moved to the
  menu, so the card stays small. The menu leaves out what the card already shows (*Visit
  website*, *Copy email*, *Copy phone*). Configs keep working: `card.fields` and `menu.items`
  bring any of them back. People's cards do not change.
- *Address and hours* in the menu shows the address (or just the location) and the opening
  hours, and its hint uses the short location instead of a long street address.
- The web page from `termcard build` shows all of an organization's fields, since it has no menu.

## termcard 1.6.3, create-termcard 1.6.3 — 2026-11-30

### termcard
- MCP setup links point to [termcard.dev/mcp](https://termcard.dev/mcp), which shows the setup
  for each AI app: the README of new cards, the hosted server's page at `mcp.termcard.dev`
  and the desktop extension's documentation link.
- The README and the MCP guide cover the hosted server in more apps: Cursor, LM Studio,
  JetBrains, VS Code (Copilot's `.mcp.json`), Claude Code, Codex, Gemini CLI, Zed, Cline,
  Continue and Goose.

### create-termcard
- The README links to [termcard.dev/mcp](https://termcard.dev/mcp) for connecting an AI app.

## termcard 1.6.2, create-termcard 1.6.2 — 2026-11-27

### termcard
- **Fix:** opening a QR code in a window shorter than the code and going back left parts of the
  code and the menu under the card. QR codes now open on the terminal's alternate screen (as
  `less` does) and going back restores the card and menu exactly. A window too small for the code
  shows how big it needs to be instead of a cut-off code, and the code appears once the window
  is resized.
- A menu taller than the window is redrawn cleanly instead of leaving lines behind.

## termcard 1.6.1, create-termcard 1.6.1 — 2026-11-27

### termcard
- Web output marks logo lines (`class="art"`), so `termcard build` pages draw block-character
  logos without gaps between lines, as terminals do.
- `npm create termcard` writes an organization's README and license in its own voice
  ("save our contact details", "the business card of Acme Labs") and shows localized titles.

## termcard 1.6.0, create-termcard 1.6.0 — 2026-11-27

### termcard
- **QR codes, two of them.** The QR entry lets the visitor pick: one saves the contact, one
  opens the website. A contact too long for a QR code is shortened to the name, organization,
  phone, email and website instead of being dropped.
- **Profiles behind one entry.** `"menu": { "links": "list" }` puts profile links behind a
  single *Profiles and links* entry. The default for organizations; people's menus are unchanged.
- **Address view.** The `address` menu entry shows the full address with *Open in maps* and
  *Copy address*. Organizations show their address this way instead of printing it on the card
  (`card.fields` can still put it there); people's cards are unchanged.

## termcard 1.5.0, create-termcard 1.5.0 — 2026-11-27

### termcard
- **Organization cards.** `"type": "organization"` introduces a company, studio, team or
  project: the name reads as one unit, *Save contact* creates a company card, and the default
  menu leads with contact, the QR code and the organization's sections.
- **Address and hours**, localizable rows; a long address wraps on the card and goes into the vCard.
- **Logo:** up to 8 lines of text art above the name, in the accent color.
- **Sections:** lists the menu opens, such as Services, Products, Projects, Talks or Open roles,
  with descriptions and links.
- **QR code:** a menu entry that shows the contact as a QR code, black on white in any terminal,
  from a small dependency-free encoder. On by default for organizations; people can add `"qr"`
  to `menu.items`. Existing cards look the same.
- The interactive menu keeps a stack of views (language picker, section lists, QR code); esc goes back.
- Under the hood: config validation is split into one module per part of the config.

## termcard 1.4.0, create-termcard 1.4.0 — 2026-11-26

### termcard
- **`"credit": true`** shows a small "Made with Termcard · termcard.dev" line under the card,
  in the terminal and on the web page. It is off unless set, so existing cards look the same;
  new cards from the wizard and from AI assistants start with it on, and anyone can turn it off.

## termcard 1.3.0, create-termcard 1.3.0 — 2026-11-26

### termcard
- **Your own menu icons:** `"menu": { "icons": { "contact": "✦", "save": "★" } }` sets the
  symbol for any built-in menu entry, and custom menu entries take an `icon` too.

## termcard 1.2.0, create-termcard 1.2.0 — 2026-11-26

### termcard
- **Card background:** `"theme": { "background": "#1d1b16" }` fills the card from border to
  border, in the terminal and on the web page; two colors (`["#1d2433", "#2e1d33"]`) make a
  left-to-right gradient. With the terminal's own text color, a readable one is picked for you.
- **Letter spacing for your name:** `"card": { "letterSpacing": 0–3 }` sets the gap between
  letters with any `nameStyle`, so a spaced name can be tighter or wider, and a plain one can
  be spaced too.
- **`npx termcard demo`** opens a sample card (John Doe, with example details) in six
  languages, so anyone can see what Termcard does before making their own.

### Docs
- Termcard works with any AI assistant or agent that supports MCP; the READMEs and the MCP
  guide now start from the standard setup (local server or hosted URL), with Claude's plugin,
  connector and desktop extension as one of the options.

## termcard 1.1.0, create-termcard 1.1.0 — 2026-11-26

### termcard
- **`npx termcard remove`** takes your published card off npm, so your details stop being
  public. Run it in the card's folder (or name the card); after you type the name to confirm,
  it deletes every version with your own npm account. When npm's unpublish policy doesn't
  allow that, it marks the card as removed instead and explains how to ask npm support to
  delete it.
- AI assistants no longer show cards that were removed or deprecated on npm.

### create-termcard
- Publishing uses the npm helper shared with `termcard remove`.

## termcard 1.0.0, create-termcard 1.0.0 — 2026-11-11

Termcard is stable. No breaking changes since 0.7.0 — 1.0 is a promise about what comes next:

- **`card.config.json` is stable.** Configs that are valid today stay valid and look the same
  in every 1.x release. New features arrive as optional fields; nothing is renamed or removed
  before 2.0. The [JSON Schema](https://termcard.dev/schema.json) describes the 1.x format.
- **The command line, the MCP tools and the library's exported functions** follow the same rule.
- Cards created from now on depend on `termcard ^1.0.0`, so they receive every 1.x update
  automatically. Cards created with 0.x keep working; run `npm install termcard@latest` in
  your card's folder and publish again to move to 1.x.

### Website
- termcard.dev offers the card builder to AI agents in the browser (WebMCP), and serves
  `llms.txt`, `robots.txt`, a sitemap and a social preview image.

## termcard 0.7.0, create-termcard 0.7.0 — 2026-11-10

### termcard
- **JSON Schema for card.config.json** at `https://termcard.dev/schema.json` (also
  `termcard/schema.json` in the package): autocompletion and inline errors in editors. It is
  generated from the validator's own rules (`npm run schema`), and tests check it stays in sync
  and agrees with the validator on valid and invalid configs.
- Configs written by `npm create termcard` and by Claude (`export_card_config`,
  `create_card_project`) start with `"$schema"`.
- The short accent line under the tagline is only drawn when there is a tagline.

### Website
- termcard.dev — introduction, live demo, Termcard in Claude, and the config builder — is
  live on Vercel, from its own repository. The hosted MCP server no longer answers on
  termcard.dev, only on mcp.termcard.dev.

## termcard 0.6.2, create-termcard 0.6.2 — 2026-11-10

### Brand
- The product is written "Termcard" everywhere people read it: READMEs, docs, the Claude plugin
  and skill, the Desktop extension, the MCP Registry entry, tool and prompt descriptions, CLI
  and wizard text and error messages. Commands, package names and code identifiers stay
  lowercase (`npx termcard`, `termcard`).

### Remote MCP server
- Rate limit per client IP (Workers rate limiting binding, 600 requests/minute) to protect
  the free request quota; Claude's shared proxy IPs keep plenty of headroom.
- Serves the icon at `/favicon.ico` and `/icon.png` for directories and clients.
- Looked-up cards are cached for 10 minutes at most and the cache is capped, so card updates
  show up and memory stays bounded.
- Scheduled health check (GitHub Actions, plain HTTP, every six hours).

### MCP server
- Server info includes the Termcard icon and website (`icons`, `websiteUrl`), so clients can
  show them.

## termcard 0.6.1, create-termcard 0.6.1 — 2026-11-09

### Project
- Contact address is now hello@termcard.dev; author links point to https://aepasahan.dev.
- Claude plugin: listing icon (`.claude-plugin/icon.png`) and `privacyPolicyUrl`.
- Display name "Termcard" in the Claude plugin, the Desktop extension, the MCP Registry and the
  MCP server info; package and command names stay `termcard`.

### Remote MCP server
- The endpoint also accepts `/mcp/` and MCP requests on the root (`https://mcp.termcard.dev`),
  so connectors configured with a trailing slash or the bare domain work.

## termcard 0.6.0, create-termcard 0.6.0 — 2026-11-09

### Remote MCP server
- `termcard/http`: the MCP server as a stateless Streamable HTTP handler
  (`createMcpHttpHandler`), for Claude on the web, desktop and mobile.
- `remote/`: Cloudflare Workers deployment (`wrangler.toml`) and a manual
  "Deploy remote MCP" workflow.
- New `export_card_config` tool (remote): returns the finished `card.config.json` and the
  commands to publish it, instead of writing files.
- MCP tools are organized by what they touch: `lookup.js`, `design.js` (no file system) and
  `project.js` (local only).
- termcard's hosted server lives at `https://mcp.termcard.dev/mcp`; `termcard.dev` redirects to
  the project page for now.

### Claude plugin
- Uses the hosted server instead of `npx`, so it works in Claude chat on the web, desktop and
  mobile without Node.js; cards are handed back with `export_card_config`.

### MCP Registry
- The entry lists the hosted server (`remotes`) next to the npm package.

### create-termcard
- Version aligned with termcard 0.6.0; no changes of its own.

## termcard 0.5.0, create-termcard 0.5.0 — 2026-11-09

### termcard
- **Create a card by chatting.** New MCP tools `list_card_options`, `preview_card`,
  `check_name` and `create_card_project`, and a `create_card` prompt. Only
  `create_card_project` writes files — into a new, empty folder — and nothing is published.
- Every tool now declares its title and whether it is read-only.
- Names on cards that include Turkish or Azerbaijani are capitalized with those rules in
  every language (Elif → ELİF).
- Project scaffolding, package-name rules and the npm availability check moved from
  create-termcard into termcard (`createProject`, `validatePackageName`, `checkAvailability`),
  so the wizard and the MCP server share one implementation.

### Claude plugin
- New `plugin/` (with `.claude-plugin/marketplace.json`): the MCP server pinned to this
  version plus a `termcard-cards` skill. Install with
  `/plugin install termcard --marketplace aepasahan/termcard`.
- The Claude Desktop extension lists the new tools and prompts and links the privacy policy.

### create-termcard
- Uses termcard's scaffolding; READMEs mention creating a card by chatting.

## termcard 0.4.0, create-termcard 0.4.0 — 2026-11-03

### termcard
- **MCP server for AI assistants.** `termcard mcp` lets Claude and other MCP clients look up
  any termcard card by its npm name; `npx <card> --mcp` serves a single card offline.
  Tools: `get_card`, `get_vcard`, `compose_email` (draft only); prompt: `introduce`.
- Cards are fetched only from the npm registry and verified against npm's integrity hash.
- New `mcp` option (default `true`) lets card owners opt out.
- Claude Desktop extension (`termcard.mcpb`) attached to each GitHub release, and an entry
  in the official MCP Registry (`io.github.aepasahan/termcard`).

### create-termcard
- Generated READMEs mention that the card works with AI assistants.

## termcard 0.3.0, create-termcard 0.3.1 — 2026-11-03

### termcard
- Nine new languages: Chinese, Hindi, Arabic, Bengali, Portuguese, Russian, Indonesian,
  Urdu and Japanese — fourteen in total.
- Right-to-left support: Arabic and Urdu are marked RTL (custom languages via
  `"meta.dir": "rtl"`), the web page switches direction, and `textDirection()` is exported.
- Combining marks (Arabic, Hebrew, Devanagari, Bengali, Japanese) no longer shift the frame.
- Names in scripts without case are no longer letter-spaced.

### Docs
- Landscape demo GIF that pans between the card and the menu.

## termcard 0.2.1, create-termcard 0.3.0 — 2026-11-03

### create-termcard
- Card packages publish only the card itself: `dist/` is no longer included or built on
  publish (enable it manually for curl integrations).
- Two READMEs: `README.md` is a short public introduction for the npm page,
  `.github/README.md` holds the owner's maintenance notes on GitHub.
- Card content is licensed "all rights reserved" by default (visitors may run the card,
  not reuse it). termcard itself stays MIT.

### All packages
- New READMEs with a demo, badges and clearer explanations.
- Releases are published with npm provenance once the repository is public.
- The website and browser config builder (`site/`) moved out of this repository; the
  `termcard/browser` entry point it uses remains part of termcard.

## 0.2.0 — 2026-11-03

### termcard
- **Themes:** eight seasonal themes — `thaw`, `bloom`, `blossom`, `solstice` (default),
  `ember`, `harvest`, `frost`, `midwinter` — replacing the previous presets. Text now
  uses the terminal's own color, so cards read well on light backgrounds too.
- **Icons:** `icons` option with `symbols`, `emoji` and `nerd` (Nerd Font) sets, shown on
  card rows, the location and menu entries; per-link `icon`.
- **Description:** `description` (up to 280 characters, localizable) replaces `about`
  and wraps to the card width.
- **Menu-only cards:** `"card": false` shows just a header and the menu.
- `termcard/browser` entry point without Node.js built-ins, for web tools.

### Website
- `site/index.html`: project page with a live demo and a browser-based config builder
  (live preview in every language, validation, download, import of existing configs).

### create-termcard
- Asks for a description; lets you pick icons and the new themes in the preview.

## 0.1.0 — 2026-11-03

First version.

### termcard
- Interactive card with keyboard menu: email draft, save contact (vCard), open website
  and profiles, copy email/phone, language picker, custom URL items.
- JSON config with full validation and readable error messages.
- Templates `classic`, `compact`, `minimal`; themes `gold`, `ocean`, `sage`, `rose`,
  `violet`, `mono` plus custom hex colors; border, name, spacing, label, field and menu
  options.
- Languages: English, Turkish, German, Spanish, French; automatic detection, `--lang`,
  per-card text overrides and custom languages.
- `termcard preview | validate | build`; build writes ANSI/plain cards, vCards, a web page
  and curl integrations (Cloudflare Workers, Next.js/Vercel, Netlify).

### create-termcard
- Wizard with live preview, template/color picker, npm name availability check and
  optional publishing; non-interactive mode with `--config`.
