import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));
const { version } = json('packages/termcard/package.json');

test('the Claude plugin, MCP Registry entry and wizard point at this termcard release', () => {
  assert.equal(json('plugin/.claude-plugin/plugin.json').version, version);
  assert.deepEqual(json('plugin/.mcp.json').mcpServers.termcard, { type: 'http', url: 'https://mcp.termcard.dev/mcp' });
  assert.equal(json('server.json').remotes[0].url, 'https://mcp.termcard.dev/mcp');
  assert.equal(json('server.json').version, version);
  assert.equal(json('server.json').packages[0].version, version);
  assert.equal(json('packages/create-termcard/package.json').dependencies.termcard, `^${version}`);
});

test('the Desktop extension declares every MCP tool and a privacy policy', async () => {
  const { createTermcardServer } = await import('../src/mcp/server.js');
  const { tools } = (await createTermcardServer().handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result;
  const manifest = json('packages/termcard/mcpb/manifest.json');
  assert.deepEqual(manifest.tools.map((t) => t.name), tools.map((t) => t.name));
  assert.ok(manifest.privacy_policies.every((url) => url.startsWith('https://')));
});

test('the Gemini CLI extension uses the hosted server and the same instructions as the Claude skill', () => {
  const gemini = json('gemini-extension.json');
  assert.equal(gemini.version, version);
  assert.deepEqual(gemini.mcpServers.termcard, { httpUrl: 'https://mcp.termcard.dev/mcp' });
  const body = (text) => text.replace(/^---[\s\S]*?---\s*/, '').replace(/^<!--[\s\S]*?-->\s*/, '').trim();
  assert.equal(body(read(gemini.contextFileName)), body(read('plugin/skills/termcard-cards/SKILL.md')));
});

test('the Cursor plugin and the OpenAI plugin use the hosted server, this release and the same skill', () => {
  const cursor = json('plugin/.cursor-plugin/plugin.json');
  assert.equal(cursor.version, version);
  assert.deepEqual(cursor.mcpServers.termcard, { url: 'https://mcp.termcard.dev/mcp' });

  const root = 'integrations/openai/termcard';
  const openai = json(`${root}/.codex-plugin/plugin.json`);
  assert.equal(openai.version, version);
  assert.deepEqual(json(`${root}/.mcp.json`).mcpServers.termcard, {
    url: 'https://mcp.termcard.dev/mcp',
    extensions: { 'com.openai': { auth: { type: 'none' } } },
  });
  assert.equal(read(`${root}/skills/termcard-cards/SKILL.md`), read('plugin/skills/termcard-cards/SKILL.md'));
  assert.doesNotMatch(read('plugin/skills/termcard-cards/SKILL.md'), /claude/i, 'the skill stays provider-neutral');
  const ui = openai.interface;
  assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30 && ui.longDescription.length <= 4000);
  assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every((p) => p.length <= 128));
  for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) assert.match(ui[key], /^https:\/\//);
  const cases = openai.extensions['com.openai'].review.test_cases;
  assert.equal(cases.positive.length, 5);
  assert.equal(cases.negative.length, 3);
});

test('every MCP tool spells out the read-only, open-world and destructive hints', async () => {
  const { createTermcardServer } = await import('../src/mcp/server.js');
  const { tools } = (await createTermcardServer().handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result;
  for (const { name, annotations } of tools) {
    for (const hint of ['readOnlyHint', 'openWorldHint', 'destructiveHint']) assert.equal(typeof annotations[hint], 'boolean', `${name}.${hint}`);
  }
});
