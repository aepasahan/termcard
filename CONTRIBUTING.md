# Contributing

Thanks for helping! Issues and pull requests are welcome.

## Setup

```bash
git clone https://github.com/aepasahan/termcard
cd termcard
npm install        # links the workspace packages; there are no external dependencies
npm test
```

Try your changes:

```bash
node packages/termcard/bin/termcard.js preview examples/full.json
node packages/create-termcard/bin/create-termcard.js --offline
```

## Layout

```
packages/termcard/src
  config/     validation, defaults, templates, themes, known services
  i18n/       language detection and locales (one file per language)
  render/     card layout and ANSI / plain / HTML output
  tui/        interactive menu
  build/      web page, vCards, curl integrations
  mcp/        MCP server: protocol, lookup and design tools, local (stdio) and remote (HTTP)
  system.js   the only module that starts other programs
plugin/       Claude plugin (MCP server + skill)
remote/       remote MCP server on Cloudflare Workers
packages/create-termcard/src
  wizard.js   questions · scaffold.js files · npm.js registry/publish · prompts.js UI
```

## Guidelines

- Keep it dependency-free and compatible with Node 18.18+ on macOS, Linux and Windows.
- Every config value is untrusted: validate in `config/schema.js`, never pass it to a shell.
- Add or update tests (`node --test`) for any behavior change.
- **Adding a language:** copy `packages/termcard/src/i18n/locales/en.js`, translate every
  key, register it in `i18n/index.js` (and in the RTL list if it is written right to left).
  A test checks that all locales have the same keys. Native speakers' reviews are very welcome:
  the newer translations (`zh-hant`, `vi`, `ko`, `fa`, `it`, `ta`, `ms`, `th`, `sw`, `fil`, `pl`, `uk`,
  `ro`, `nl`, `el`, `hu`, `cs`, `he`) have not been reviewed by a native speaker yet. Scripts with
  combining marks also need their ranges in `COMBINING` (`src/text.js`) so cards stay aligned.
- Note user-facing changes in `CHANGELOG.md`. Versions follow [Semantic Versioning](https://semver.org).

## Releasing

1. Bump the version in the changed packages and move the `Unreleased` notes in
   `CHANGELOG.md` under the new version. When Termcard's version changes, update it in
   `plugin/.claude-plugin/plugin.json` and `server.json` too — a test checks that they match.
   Redeploy the remote server (**Deploy remote MCP**) so it runs the released code.
2. Run the **Release** workflow (or push a `v*` tag). It runs all checks and publishes
   every package whose version is not on npm yet. It needs an `NPM_TOKEN` repository
   secret with publish rights.
