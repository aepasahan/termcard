# Termcard for Claude

Create your own terminal business card in a conversation, and look up anyone else's.

[Termcard](https://github.com/aepasahan/termcard) cards are interactive business cards for the
terminal. This plugin brings them to Claude:

- **Create your card by chatting.** Claude asks for your details, previews the card, suggests
  a theme and icons, checks that your name is free on npm and hands you a ready
  `card.config.json`. Whether and when to publish it is up to you.
- **Look people up.** Ask *"Who is aepasahan and how can I reach him?"* and Claude reads that
  person's card — first-hand information, in your language. Cards hosted on termcard.dev
  (`jane`, or a colleague's `acme/ali`) work too.
- **Find people.** Ask for *"a Rust developer in Berlin"* and Claude searches the cards their
  owners chose to show on the public [card wall](https://termcard.dev/wall).
- **Save contacts and draft emails.** Claude returns a vCard, or a draft email as a `mailto:`
  link that you review and send yourself.

## Install

In Claude Code:

```
/plugin install termcard --marketplace aepasahan/termcard
```

In the Claude app, add the marketplace `aepasahan/termcard` under **Customize › Plugins**.

## What's inside

| Component | |
| --------- | --- |
| MCP server `termcard` | Termcard's hosted MCP server at `https://mcp.termcard.dev/mcp` (no sign-in). Tools: `get_card`, `search_cards`, `list_open_roles`, `get_vcard`, `compose_email`, `list_card_options`, `preview_card`, `check_name`, `export_card_config`, all read-only. Prompts: `introduce`, `create_card`. |
| Skill `termcard-cards` | Teaches Claude the workflow for looking up and creating cards, and how to help when the tools aren't available. |

It works in Claude chat on the web, desktop and mobile, in Cowork and in Claude Code — nothing to
install. The plugin declares this one server (in `.mcp.json`) and nothing else.

## What it runs, sends and writes

- It connects to Termcard's MCP server at `https://mcp.termcard.dev/mcp`, hosted on Cloudflare Workers. The
  server's source is the open-source [`termcard`](https://github.com/aepasahan/termcard) package.
- The server contacts only two hosts, and never sends them anything about you:
  - `registry.npmjs.org`, to read a card published on npm or to check whether a name is free,
    sending only the package name. Cards are read as data, never run, and are verified against
    npm's integrity hash.
  - `termcard.dev`, to read a card hosted there (sending the card's name and a broad label for
    the assistant app: claude, chatgpt, gemini, copilot, cursor or other) and, for `search_cards`,
    to read the public list of cards on the card wall. termcard.dev adds one to the card's anonymous count of reads by AI assistants,
    which its owner sees as numbers; nothing identifies you or your conversation.
- It runs no commands, installs no packages and writes nothing to your computer: a card you create
  is handed to you as `card.config.json`. Nothing is ever published or sent on your behalf.

## Privacy Policy

- **Data collection:** the plugin collects no personal data, no analytics and no telemetry.
- **Usage and storage:** card details you share are used only to validate, preview and export
  the card during the request. The server is stateless and stores nothing.
- **Third-party sharing:** requests are processed by Cloudflare as the hosting provider. Package
  names you look up or check are sent to the npm registry (`registry.npmjs.org`); names of cards
  hosted on termcard.dev, with the assistant label described above, are sent to termcard.dev.
  Nothing else is shared with anyone.
- **Data retention:** the MCP server keeps no request logs and no stored data; looked-up cards are
  cached in memory for a short time and then discarded. termcard.dev keeps only the per-card
  count described above.
- **Contact:** [hello@termcard.dev](mailto:hello@termcard.dev) ·
  [security reports](https://github.com/aepasahan/termcard/security/advisories/new)

The full policy is in [PRIVACY.md](https://github.com/aepasahan/termcard/blob/main/PRIVACY.md).

## License

MIT · Made by [Ahmet Erkan Paşahan](https://aepasahan.dev)
