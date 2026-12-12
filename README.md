<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <img src="docs/logo-light.png" alt="Termcard" width="318" height="80">
  </picture>
</h1>

**Your business card, in the terminal.**

Created by [Ahmet Erkan Paşahan](https://github.com/aepasahan) · [termcard.dev](https://termcard.dev) · [Docs](https://termcard.dev/docs) · [Examples](https://termcard.dev/examples)

[![npm](https://img.shields.io/npm/v/termcard?color=87afd7&label=npm)](https://www.npmjs.com/package/termcard)
[![Tests](https://img.shields.io/github/actions/workflow/status/aepasahan/termcard/ci.yml?branch=main&label=tests)](https://github.com/aepasahan/termcard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518.18-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript/Guide/Modules)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](packages/termcard/package.json)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey)](#requirements)

<a href="https://www.producthunt.com/products/termcard?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-termcard"><img alt="Termcard - Your business card as a command, readable by AI agents | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1332396&amp;theme=dark&amp;t=1796151716867"></a>

<img src="docs/demo.gif" width="720" alt="Animated demo: npx aepasahan opens a business card in the terminal, the menu shows a small QR code, and a phone scans it and saves the contact">

</div>

## What is it?

Developers and designers spend their day in the terminal, so why not meet them there?
[Termcard](https://termcard.dev) turns a short description of who you are into a small interactive program that
anyone can open with one command:

```bash
npx yourname
```

Your visitor sees a clean business card and a menu. With a few keystrokes they can write
you an email, save you to their contacts, open your website and profiles, or switch the
card to their own language. Nothing to install, nothing to sign up for.

Creating your own takes about two minutes and no code, in the [browser builder](https://termcard.dev/build) or the terminal:

```bash
npm create termcard@latest
```

A short [wizard](packages/create-termcard) asks for your details, shows a live preview, checks that your name is free
on [npm](https://www.npmjs.com) and publishes the card for you. Step by step: [How to make an npx business card](https://termcard.dev/guides/npx-business-card).

## What your visitors can do

- **Get in touch** — opens a new email to you in their mail app
- **Save contact** — adds your [vCard](https://en.wikipedia.org/wiki/VCard) to their address book, or scan a [QR code](https://termcard.dev/guides/qr-contact) with a phone
- **Visit your website and profiles** — [LinkedIn](https://www.linkedin.com), [GitHub](https://github.com), [X](https://x.com), [Behance](https://www.behance.net), [Dribbble](https://dribbble.com) and more
- **Copy your email or phone number** to the clipboard
- **Switch language** — the card follows their system language and can be changed from the menu

## Features

- **No code to fork or edit.** Your card is a single, validated JSON file ([schema](https://termcard.dev/schema.json)).
- **[32 languages](docs/configuration.md#languages) built in** — the card opens in the visitor's language: the world's most spoken languages and those with the most developers, from Chinese, Hindi and Spanish to Korean, Vietnamese, Tamil and Polish, right-to-left Arabic, Persian, Urdu and Hebrew included — and you can add your own.
- **[Eight seasonal color themes](docs/configuration.md#theme)**, from *thaw* to *midwinter*, designed to look calm on both dark and light terminals.
- **Four layouts (one wide *company* layout with a colored band), optional icons and a short description**; choose which details appear, in what order, or show only the menu.
- **Cards for people and [organizations](https://termcard.dev/guides/company-cards).** Companies, studios and teams get a logo, address and hours, lists such as *Services* or *Open roles*, and a QR code that saves the contact.
- **Companies: open roles that developers and AI assistants can find.** List your jobs on the card (*Open roles* in the menu, with apply links), add a call to action such as *Book a demo*, contacts by department and a *Trusted by* line. AI assistants find the roles with `list_open_roles`, and the web page carries schema.org `JobPosting` data for search engines.
- **Ready for AI assistants and agents.** A built-in [MCP server](docs/mcp.md) lets any MCP-capable assistant read cards, save contacts and draft emails.
- **Updates reach everyone.** Cards depend on Termcard, so improvements arrive without republishing your card.
- **Private and safe by design.** Zero dependencies, no tracking, and every value in a card is validated and sanitized before it reaches anyone's terminal.

## Ask your AI assistant

Termcard speaks the [Model Context Protocol](https://modelcontextprotocol.io), so it works
with any AI assistant or agent that supports MCP: [Cursor](https://cursor.com), [VS Code](https://code.visualstudio.com), [Windsurf](https://windsurf.com), [Claude](https://claude.ai), [ChatGPT](https://chatgpt.com),
[Gemini CLI](https://github.com/google-gemini/gemini-cli) and more ([guide](https://termcard.dev/guides/ai-assistants)). **Create your card just by chatting** (*"Create my terminal business
card"*), or look up anyone's card by name, save them as a contact or draft an email.
Nothing is ever published or sent on your behalf.

Add the local server to your client's MCP settings:

```json
{ "mcpServers": { "termcard": { "command": "npx", "args": ["-y", "termcard", "mcp"] } } }
```

Or connect to the hosted server, no install needed: `https://mcp.termcard.dev/mcp`.
[termcard.dev/mcp](https://termcard.dev/mcp) has the setup for your app, with one-click installs
for some apps. [Termcard for AI assistants](docs/mcp.md) covers the same setup, the Claude plugin, the desktop
extension and every tool. Card owners can opt out with `"mcp": false`.

## Customizing your card

Everything lives in `card.config.json`. Only your name is required:

```json
{
  "$schema": "https://termcard.dev/schema.json",
  "name": "Jane Doe",
  "tagline": "@studio",
  "email": "jane@example.com",
  "website": "https://jane.example.com",
  "links": ["https://www.linkedin.com/in/janedoe", "https://github.com/janedoe"],
  "language": { "available": ["en", "de"] },
  "theme": "frost",
  "icons": "symbols"
}
```

The [configuration guide](docs/configuration.md) covers every option, and
[`examples/full.json`](examples/full.json) shows them all together. The `$schema` line gives you
autocompletion and inline errors in your editor.

### Design your own: Termcard Kit

The built-in templates are made of open building blocks, and so can your card be. Arrange the blocks
yourself with a `layout` (no code), or write a template package (`termcard-template-<name>`) that
anyone can use. Start with [docs/kit.md](docs/kit.md) and the examples in
[`examples/templates`](examples/templates).

## Command line

Termcard also ships a small tool for card owners. Visitors never see or need it.

| Command | What it does |
| ------- | ------------ |
| `npx termcard demo` | Opens a sample card, so you can see what Termcard does. |
| `npx termcard <name>` | Opens a card hosted on termcard.dev ([Termcard Pro](https://termcard.dev/pricing)). |
| `npx termcard preview` | Opens your card locally, exactly as visitors will see it. |
| `npx termcard validate` | Checks your config and explains any mistakes. |
| `npx termcard mcp` | Runs the MCP server for AI assistants (see [docs/mcp.md](docs/mcp.md)). |
| `npx termcard build` | Optional. Exports your card for use outside the terminal: a web page, vCards and plain-text versions, plus ready-made code so that `curl yourdomain.com` prints your card. |
| `npx termcard remove` | Takes your published card off npm, so your details are no longer public. |

## Requirements

[Node.js](https://nodejs.org) 18.18 or newer on macOS, Linux or Windows. Visitors need nothing but `npx`, which
comes with Node.js.

## Project

This repository contains two packages:

| Package | |
| ------- | --- |
| [`termcard`](packages/termcard) | Renders and runs the cards. Every card depends on it. |
| [`create-termcard`](packages/create-termcard) | The setup wizard behind `npm create termcard`. |

Also here: [`plugin/`](plugin) (the Claude plugin) and [`remote/`](remote) (the hosted MCP server).
The website and the hosted service at [termcard.dev](https://termcard.dev) (hosted cards, Pro and
Team) are run separately and are not part of this repository. Logos, screenshots and copy for press:
[termcard/brand](https://github.com/termcard/brand).

Termcard follows [Semantic Versioning](https://semver.org): a card config that works with 1.0
keeps working in every 1.x release. See [CHANGELOG.md](CHANGELOG.md).

### Name and logo

The code is MIT-licensed; the **Termcard** name, the termcard.dev domain and the logo are not part
of that license. Your own cards, templates, articles and integrations can use the name freely; a
fork or a hosted service needs a name of its own. Details: [TRADEMARKS.md](TRADEMARKS.md).

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Please report
security issues privately as described in [SECURITY.md](SECURITY.md). How Termcard handles
personal data is described in [PRIVACY.md](PRIVACY.md).

---

<div align="center">

Designed and built by **[Ahmet Erkan Paşahan](https://github.com/aepasahan)** ·
[aepasahan.dev](https://aepasahan.dev) · [LinkedIn](https://www.linkedin.com/in/aepasahan) · [X](https://x.com/aepasahan_dev) ·
try it: `npx aepasahan`

[X @termcard_dev](https://x.com/termcard_dev) · [LinkedIn](https://www.linkedin.com/company/termcard) · [Bluesky](https://bsky.app/profile/termcard.dev) · [hello@termcard.dev](mailto:hello@termcard.dev)

Released under the [MIT License](LICENSE).

</div>
