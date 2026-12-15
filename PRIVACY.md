# Privacy

Termcard is designed so that no personal data about the people who run a card is
collected, stored or transmitted.

## People running a card (`npx <name>`)

- **No tracking, analytics or telemetry.** A card makes no network requests of its own. The one
  exception is a card hosted on termcard.dev (Termcard Pro): `npx termcard <name>` downloads that
  card's config from termcard.dev, sending only its name, and termcard.dev counts the open (a number
  per day for the card's owner; nothing about the visitor). See the
  [site's privacy policy](https://termcard.dev/privacy#pro).
- Actions such as *Get in touch*, *Visit website* or *Copy email* hand a link to the
  visitor's own email client, browser or clipboard, only when they choose that action.
  *Open in maps* opens the card owner's address in Google Maps the same way.
- QR codes are drawn in the terminal; drawing them sends nothing anywhere. A published card's
  contact code is a link to its page on termcard.dev (`https://termcard.dev/c/<name>`): a phone
  that scans it opens that page, which reads the card from npm and offers its vCard. termcard.dev
  keeps no record of who opened it beyond its host's standard request logs (see the
  [site's privacy policy](https://termcard.dev/privacy)). A card without an npm name puts the
  contact itself in the code.
- *Save contact* writes the card owner's vCard to a private temporary folder
  (permissions `0600`) on the visitor's machine and opens it. Nothing about the visitor
  is written.
- Language detection reads local environment variables only; the result is never sent
  anywhere.

npm itself records anonymous download counts for public packages. This is outside
Termcard's control and covered by the [npm privacy policy](https://docs.npmjs.com/policies/privacy).

## Card owners (`npm create termcard`)

- Everything you enter in the wizard is written to `card.config.json` on your machine
  and **becomes public when you publish**. The wizard says so before the first question.
  Only add details you are comfortable sharing publicly; all fields except your name are
  optional.
- The wizard sends **only the package name** to `registry.npmjs.org` to check whether it
  is available. Use `--offline` to skip this check.
- Publishing is done by your own npm CLI with your own npm account, and only after you
  confirm.
- **To remove your card**, run `npx termcard remove` in the card's folder (or
  `npx termcard remove <name>`). After you confirm, it deletes every version from npm with
  your own npm account. If npm's [unpublish policy](https://docs.npmjs.com/policies/unpublish)
  doesn't allow that, it marks the card as removed instead: `npx` then warns people, Termcard's
  AI tools stop showing it, and you can ask [npm support](https://www.npmjs.com/support) to
  delete it (citing your right to erasure under GDPR/KVKK). Copies people already downloaded
  and web pages you built from the card are outside Termcard's reach; delete those yourself.

## AI assistants (MCP)

- The MCP server only answers questions an assistant sends it, on the user's own machine.
  It has no tracking and stores nothing.
- To look up a card by name, it contacts `registry.npmjs.org`, sending the package name, the
  same request `npx` makes; for a card hosted on termcard.dev (Termcard Pro or Team), it asks
  `termcard.dev` with the card's name, the same request `npx termcard <name>` makes, and
  termcard.dev adds one to that card's anonymous count of reads by AI assistants. With it goes a
  broad label for the assistant (claude, chatgpt, gemini, copilot, cursor or other), taken from the
  name the assistant's app gives itself; nothing about the person using it is sent.
  `search_cards` reads the public list of cards on the termcard.dev card wall. Those two hosts
  are the only ones it contacts. A card run as `npx <name> --mcp` makes no network requests at
  all.
- It shares only what the card already shows publicly. Card owners can opt out with
  `"mcp": false`.
- Drafted emails are returned to the user as `mailto:` links and are never sent.
- When creating a card, the details you give are used only to build it. `check_name` sends the
  proposed package name to `registry.npmjs.org`; `create_card_project` writes the card only to
  the new, empty folder you confirm on your own computer. Nothing is published for you.

- The remote MCP server (for assistants that connect to remote MCP servers) runs the same tools on
  Cloudflare Workers. It is stateless, stores nothing between requests and keeps no request
  logs; the session id it hands out only carries that assistant label back with each request; Cloudflare processes connection metadata as the hosting provider. It cannot write
  files: a card you create is returned to you as `card.config.json`.

Contact for privacy questions: hello@termcard.dev.

## Web page and curl integrations

The generated `index.html` loads no external resources, sets a restrictive Content
Security Policy and `no-referrer`. The optional site integrations fetch the published
card text from jsDelivr; jsDelivr sees your server's request, not the visitor's.
