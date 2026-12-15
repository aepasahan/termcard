import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { assistantOf, assistantOfSession, sessionIdFor } from '../src/mcp/client.js';
import { createMcpHttpHandler } from '../src/mcp/http.js';
import { createServer } from '../src/mcp/protocol.js';

test('client names map to broad assistant labels', () => {
  assert.equal(assistantOf('claude-ai'), 'claude');
  assert.equal(assistantOf('claude-code'), 'claude');
  assert.equal(assistantOf('openai-mcp'), 'chatgpt');
  assert.equal(assistantOf('codex-mcp-client'), 'chatgpt');
  assert.equal(assistantOf('gemini-cli-mcp-client'), 'gemini');
  assert.equal(assistantOf('Visual Studio Code'), 'copilot');
  assert.equal(assistantOf('cursor-vscode'), 'cursor');
  assert.equal(assistantOf('Cursor'), 'cursor');
  assert.equal(assistantOf('my-agent'), 'other');
  assert.equal(assistantOf(''), null);
  assert.equal(assistantOf(undefined), null);
});

test('session ids carry only a known label', () => {
  assert.equal(assistantOfSession(sessionIdFor('claude')), 'claude');
  assert.equal(assistantOfSession(sessionIdFor(null)), 'other');
  assert.equal(assistantOfSession('evil.00000000-0000-0000-0000-000000000000'), null);
  assert.equal(assistantOfSession('claude'), null);
  assert.equal(assistantOfSession(null), null);
});

// A site that answers any hosted card and records what was asked.
function fakeSite() {
  const calls = [];
  return {
    calls,
    fetch: async (url) => {
      calls.push(String(url));
      if (String(url).startsWith('https://termcard.dev/api/pro/cards/')) return new Response(JSON.stringify({ config: { name: 'Jane Doe' } }), { status: 200 });
      return new Response('', { status: 404 });
    },
  };
}

test('over HTTP, the assistant named at initialize is sent with its card reads', async () => {
  const site = fakeSite();
  const handle = createMcpHttpHandler({ version: '9.9.9', fetch: site.fetch });
  const post = (message, headers = {}) => handle(new Request('https://mcp.example/mcp', {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(message),
  }));
  const init = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', clientInfo: { name: 'claude-ai', version: '1' } } });
  const session = init.headers.get('mcp-session-id');
  assert.match(session, /^claude\./);

  await post({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_card', arguments: { name: 'termcard.dev/jane' } } }, { 'mcp-session-id': session });
  assert.deepEqual(site.calls, ['https://termcard.dev/api/pro/cards/jane?via=mcp&client=claude']);

  // Without a session id (a client that does not keep one), the read is still counted, unlabelled.
  await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_card', arguments: { name: 'termcard.dev/john' } } });
  assert.equal(site.calls[1], 'https://termcard.dev/api/pro/cards/john?via=mcp');
});

test('over stdio, the assistant named at initialize reaches the tools', async () => {
  const seen = [];
  const server = createServer({ name: 't', version: '1', tools: [{ name: 'probe', title: 'Probe', description: '', inputSchema: { type: 'object' }, run: (_, context) => (seen.push(context.client), 'ok') }] });
  const input = new PassThrough();
  const output = new PassThrough();
  const done = server.serve(input, output);
  input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { clientInfo: { name: 'openai-mcp' } } })}\n`);
  input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'probe' } })}\n`);
  input.end();
  await done;
  assert.deepEqual(seen, ['chatgpt']);
});
