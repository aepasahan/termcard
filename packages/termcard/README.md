<div align="center">

<a href="https://termcard.dev"><img src="https://raw.githubusercontent.com/aepasahan/termcard/main/docs/logo-light.png" alt="Termcard" width="318" height="80"></a>

### Your business card, in the terminal.

People meet you with one command, `npx yourname`, and AI assistants can read your card too.

[![Create your card](https://img.shields.io/badge/Create%20your%20card-D7AF5F?style=for-the-badge&logo=npm&logoColor=0A0A0B)](https://www.npmjs.com/package/create-termcard)
[![Build it in the browser](https://img.shields.io/badge/Build%20in%20the%20browser-0A0A0B?style=for-the-badge&logo=googlechrome&logoColor=D7AF5F)](https://termcard.dev/build)
[![Try the demo](https://img.shields.io/badge/npx%20termcard%20demo-1C1C1F?style=for-the-badge&logo=gnubash&logoColor=87AFD7)](#try-it-now)

[![npm](https://img.shields.io/npm/v/termcard?color=87afd7&label=npm)](https://www.npmjs.com/package/termcard)
[![Downloads](https://img.shields.io/npm/dm/termcard?color=D7AF5F&label=downloads)](https://www.npmjs.com/package/termcard)
[![Tests](https://img.shields.io/github/actions/workflow/status/aepasahan/termcard/ci.yml?branch=main&label=tests)](https://github.com/aepasahan/termcard/actions/workflows/ci.yml)
[![Languages](https://img.shields.io/badge/languages-32-D7AF5F)](https://termcard.dev/docs/configuration#languages)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](https://www.npmjs.com/package/termcard?activeTab=dependencies)
[![MCP](https://img.shields.io/badge/MCP-server-8A63D2)](https://termcard.dev/mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/aepasahan/termcard/blob/main/LICENSE)

<img src="https://raw.githubusercontent.com/aepasahan/termcard/main/docs/demo.gif" width="720" alt="Animated demo: npx aepasahan opens a business card in the terminal, the menu shows a small QR code, and a phone scans it and saves the contact">

**[Website](https://termcard.dev)** · **[Docs](https://termcard.dev/docs)** · **[Examples](https://termcard.dev/examples)** · **[Card wall](https://termcard.dev/wall)** · **[AI apps](https://termcard.dev/mcp)** · **[GitHub](https://github.com/aepasahan/termcard)**

</div>

## Try it now

```bash
npx termcard demo
```

Nothing to install: a sample card opens in your terminal. Use the arrow keys, then press <kbd>q</kbd> to leave.

## Make your own

You don't install this package yourself. Pick the way you like:

| | How | |
|:-:|---|---|
| 🧙 | **Wizard in your terminal** | `npm create termcard@latest` |
| 🌐 | **Builder in your browser** with a live preview | [termcard.dev/build](https://termcard.dev/build) |
| 💬 | **Chat with your AI assistant**: *"Create my terminal business card"* | [termcard.dev/mcp](https://termcard.dev/mcp) |
| 🐙 | **From GitHub**, no installs: use the template, run one workflow | [termcard/card-template](https://github.com/termcard/card-template) |

Then anyone can meet you with:

```bash
npx yourname
```

## What visitors can do

| | |
|:-:|---|
| ✉️ | **Get in touch**: a new email to you opens in their mail app |
| 📇 | **Save your contact**: your vCard goes straight to their address book |
| 📱 | **Scan a QR code** drawn in the terminal, and save you on their phone |
| 🔗 | **Open your website and profiles**: LinkedIn, GitHub, X, Behance, Dribbble and more |
| 📋 | **Copy** your email address or phone number |
| 🌍 | **Read it in their language**: 32 built in, right-to-left included, picked automatically |

Flags such as `--lang tr`, `--card` (no menu) and `--vcard` work on every card.

## A look inside

<table>
  <tr>
    <td><img src="https://raw.githubusercontent.com/termcard/brand/main/screenshots/termcard-02-qr.png" alt="Scan the QR code drawn in the terminal and save the contact on a phone"></td>
    <td><img src="https://raw.githubusercontent.com/termcard/brand/main/screenshots/termcard-04-company.png" alt="A company card with a text logo, services and open roles"></td>
  </tr>
  <tr>
    <td align="center"><b>Scan it, save it</b></td>
    <td align="center"><b>Cards for companies, too</b></td>
  </tr>
  <tr>
    <td><img src="https://raw.githubusercontent.com/termcard/brand/main/screenshots/termcard-05-languages.png" alt="The same card in Korean and in Turkish"></td>
    <td><img src="https://raw.githubusercontent.com/termcard/brand/main/screenshots/termcard-03-ai.png" alt="An AI assistant answers from a published card through MCP"></td>
  </tr>
  <tr>
    <td align="center"><b>Speaks your visitor's language</b></td>
    <td align="center"><b>Readable by AI assistants</b></td>
  </tr>
</table>

## Features

| | |
|---|---|
| 📄 **One JSON file** | `card.config.json`, validated with clear messages. No code to fork. |
| 🎨 **Eight seasonal themes** | *thaw, bloom, blossom, solstice, ember, harvest, frost, midwinter*, for dark and light terminals |
| 🧩 **Layouts and icons** | Three layouts; symbols, emoji or Nerd Font icons; a menu-only card if you like |
| 🏢 **People and companies** | Title, status line, logo, services, open roles, address and opening hours |
| 🌍 **32 languages** | Your own wording for any text, and new languages of your own |
| 🔒 **Safe by design** | Zero dependencies, no tracking, every value sanitized, nothing runs through a shell |

## Ask your AI assistant

Termcard includes an MCP server. In any assistant or agent that supports MCP, **create your card by chatting**,
or look up anyone's card by name, save them as a contact or draft an email. Nothing is published or sent for you.

[![Claude](https://img.shields.io/badge/Claude-D97757?logo=claude&logoColor=white)](https://termcard.dev/mcp)
[![ChatGPT](https://img.shields.io/badge/ChatGPT-10A37F)](https://termcard.dev/mcp)
[![Cursor](https://img.shields.io/badge/Cursor-000000?logo=cursor&logoColor=white)](https://termcard.dev/mcp)
[![VS Code](https://img.shields.io/badge/VS%20Code-007ACC)](https://termcard.dev/mcp)
[![Gemini](https://img.shields.io/badge/Gemini%20CLI-8E75B2?logo=googlegemini&logoColor=white)](https://termcard.dev/mcp)

```json
{ "mcpServers": { "termcard": { "command": "npx", "args": ["-y", "termcard", "mcp"] } } }
```

Or connect the hosted server: `https://mcp.termcard.dev/mcp`. Step-by-step setup for each app: [termcard.dev/mcp](https://termcard.dev/mcp).

## For card owners

```bash
npx termcard preview     # see your card exactly as visitors will
npx termcard validate    # check card.config.json and explain any mistakes
npx termcard build       # optional: web page, vCards and curl files for your website
npx termcard remove      # take your published card off npm
```

Using Termcard in your own package takes two lines:

```js
#!/usr/bin/env node
import { start } from 'termcard';

await start(new URL('../card.config.json', import.meta.url));
```

Every option is in the [configuration guide](https://termcard.dev/docs/configuration).

> 💡 **Requirements:** Node.js 18.18 or newer, on macOS, Linux or Windows.

---

<div align="center">

Designed and built by **[Ahmet Erkan Paşahan](https://github.com/aepasahan)** at **[Creetivelab](https://www.creetivelab.com)** ·
[aepasahan.dev](https://aepasahan.dev) · [LinkedIn](https://www.linkedin.com/in/aepasahan) · [X](https://x.com/termcard_dev)

Say hello: `npx aepasahan` · MIT License · [Name and logo](https://github.com/aepasahan/termcard/blob/main/TRADEMARKS.md)

</div>
