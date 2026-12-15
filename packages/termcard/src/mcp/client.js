/**
 * Which AI assistant is calling the MCP server, as one of a few broad labels, for the card owner's
 * statistics ("AI reads: Claude 12, ChatGPT 4"). It comes from the name the client gives itself in
 * `initialize` (clientInfo.name), which the client reports about itself and could fake: it is a
 * rough split, never proof. Nothing about the person using the assistant is read or sent.
 */

export const ASSISTANTS = ['claude', 'chatgpt', 'gemini', 'copilot', 'cursor', 'other'];

// Checked in order: Cursor calls itself "cursor-vscode", so VS Code is checked after Cursor.
const PATTERNS = [
  ['claude', /claude|anthropic/i],
  ['chatgpt', /chatgpt|openai|codex/i],
  ['gemini', /gemini|google/i],
  ['cursor', /cursor/i],
  ['copilot', /copilot|visual studio code|vscode/i],
];

/** The assistant's label for a client name, or 'other'; null when there is no name at all. */
export function assistantOf(clientName) {
  if (typeof clientName !== 'string' || !clientName.trim()) return null;
  return PATTERNS.find(([, re]) => re.test(clientName))?.[0] ?? 'other';
}

// The remote server is stateless, so `initialize` and later tool calls are separate requests. The
// label travels in the session id handed out at `initialize` (Mcp-Session-Id), which clients send
// back with every request: "<label>.<random>". Nothing is stored on the server.
const SESSION = /^([a-z]+)\.[0-9a-f-]{36}$/;

export const sessionIdFor = (label) => `${label ?? 'other'}.${crypto.randomUUID()}`;

/** The label carried by a session id, or null. */
export function assistantOfSession(sessionId) {
  const label = SESSION.exec(sessionId ?? '')?.[1];
  return ASSISTANTS.includes(label) ? label : null;
}
