<div align="center">

<a href="https://termcard.dev"><img src="https://raw.githubusercontent.com/aepasahan/termcard/main/docs/logo-light.png" alt="Termcard" width="318" height="80"></a>

### create-termcard

**Create and publish your terminal business card in about two minutes.**

[![Start the wizard](https://img.shields.io/badge/npm%20create%20termcard-D7AF5F?style=for-the-badge&logo=npm&logoColor=0A0A0B)](#start)
[![Build it in the browser](https://img.shields.io/badge/Build%20in%20the%20browser-0A0A0B?style=for-the-badge&logo=googlechrome&logoColor=D7AF5F)](https://termcard.dev/build)

[![npm](https://img.shields.io/npm/v/create-termcard?color=87afd7&label=npm)](https://www.npmjs.com/package/create-termcard)
[![Downloads](https://img.shields.io/npm/dm/create-termcard?color=D7AF5F&label=downloads)](https://www.npmjs.com/package/create-termcard)
[![Tests](https://img.shields.io/github/actions/workflow/status/aepasahan/termcard/ci.yml?branch=main&label=tests)](https://github.com/aepasahan/termcard/actions/workflows/ci.yml)
[![Languages](https://img.shields.io/badge/languages-32-D7AF5F)](https://termcard.dev/docs/configuration#languages)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/aepasahan/termcard/blob/main/LICENSE)

<img src="https://raw.githubusercontent.com/termcard/brand/main/screenshots/termcard-08-create.png" width="720" alt="The create-termcard wizard asking for a name, languages and a theme, with a live preview of the card">

**[Website](https://termcard.dev)** · **[Docs](https://termcard.dev/docs)** · **[Examples](https://termcard.dev/examples)** · **[termcard on npm](https://www.npmjs.com/package/termcard)**

</div>

## Start

```bash
npm create termcard@latest
```

No code and no templates to fork: answer a few questions and your card is live. Anyone can then open it with:

```bash
npx yourname
```

## How it works

| Step | | |
|:-:|---|---|
| ![1](https://img.shields.io/badge/1-D7AF5F?style=flat-square) | **Tell it about you** | Name, role, a short description, email, website and profiles. Only your name is required. |
| ![2](https://img.shields.io/badge/2-D7AF5F?style=flat-square) | **Choose languages** | 32 are built in, from Chinese, Hindi and Spanish to Korean, Vietnamese and Tamil. |
| ![3](https://img.shields.io/badge/3-D7AF5F?style=flat-square) | **Make it yours** | A live preview while you try three layouts, eight seasonal themes and icon styles. |
| ![4](https://img.shields.io/badge/4-D7AF5F?style=flat-square) | **Pick a name** | The wizard checks that it's free on npm. |
| ![5](https://img.shields.io/badge/5-D7AF5F?style=flat-square) | **Publish** | Say yes: it signs you in to npm if needed and publishes your card. |

To change anything later, edit `card.config.json` in the created folder and publish again.

## Other ways to create a card

| | |
|:-:|---|
| 🌐 | **In the browser** with a live preview: [termcard.dev/build](https://termcard.dev/build) |
| 💬 | **By chatting with your AI assistant**: *"Create my terminal business card."* Setup: [termcard.dev/mcp](https://termcard.dev/mcp) |
| 🐙 | **From GitHub**, without installing anything: [termcard/card-template](https://github.com/termcard/card-template) |

Already have a `card.config.json`? Create the package from it directly:

```bash
npm create termcard@latest -- --config card.config.json --name yourname --publish
```

Run with `--help` to see every option.

## Ready for AI assistants

Anyone using the [Termcard MCP server](https://termcard.dev/mcp) can ask their assistant about you by name, and it
answers from your card instead of guessing. Set `"mcp": false` in `card.config.json` to opt out.

## Privacy

> 🔒 Everything you enter becomes public once your card is published, so share only what you're comfortable with.
> The wizard sends nothing anywhere except your chosen package name to npm, to check that it's free
> (skip this with `--offline`). Take your card down any time with `npx termcard remove`.

**Requirements:** Node.js 18.18 or newer, on macOS, Linux or Windows, and a free [npm account](https://www.npmjs.com/signup) to publish.

---

<div align="center">

Designed and built by **[Ahmet Erkan Paşahan](https://github.com/aepasahan)** at **[Creetivelab](https://www.creetivelab.com)** ·
[aepasahan.dev](https://aepasahan.dev) · [LinkedIn](https://www.linkedin.com/in/aepasahan) · [X](https://x.com/termcard_dev)

Say hello: `npx aepasahan` · MIT License · [Name and logo](https://github.com/aepasahan/termcard/blob/main/TRADEMARKS.md)

</div>
