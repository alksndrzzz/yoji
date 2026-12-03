// DEV STUB (fork, not shipped): a local MCP server (Streamable HTTP) that answers like «Пульт» with mock data, to try
// the «Агенты» tab without the real server. Run: node --experimental-strip-types src/renderer/src/factory/dev-stub/pult-stub.mjs
// Then in yoji: Settings → MCP servers → Add, URL http://127.0.0.1:8460/mcp, token `stub-token` (a dummy this stub checks).
import { createServer } from 'node:http';
import { agentsList, threads, morning, mergeSummary } from './fixture.ts';

const PORT = Number(process.env.PORT ?? 8460);
const TOKEN = 'stub-token';
const state = structuredClone({ threads });
const now = () => new Date().toISOString();
const summaries = () => state.threads.map(({ messages, jobs, ...s }) => s);
const find = (id) => state.threads.find((t) => t.id === id);
const schema = (props = {}, required = []) => ({ type: 'object', properties: props, required });
const str = { type: 'string' };
const TOOLS = [
  ['agents_list', 'Who can take a session', schema()], ['agent_sessions', 'Recent agent sessions', schema()],
  ['agent_session_read', 'Read an agent session', schema({ thread: str }, ['thread'])],
  ['agent_session_start', 'Start an agent session', schema({ agent: str, task: str, title: str, model: str }, ['agent', 'task'])],
  ['agent_session_reply', 'Write in an agent session', schema({ thread: str, body: str }, ['thread', 'body'])],
  ['agent_session_merge', 'Merge a session\'s pull request', schema({ thread: str, job: str, confirmation: str, approvedSummary: str }, ['thread', 'job'])],
  ['morning_summary', 'Morning summary', schema()],
].map(([name, description, inputSchema]) => ({ name, description, inputSchema }));
const issued = new Set();

function run(name, a = {}) {
  if (name === 'agents_list') return agentsList;
  if (name === 'agent_sessions') return summaries();
  if (name === 'morning_summary') return morning;
  const th = a.thread ? find(a.thread) : null;
  if (name === 'agent_session_read') { if (!th) throw new Error('No such thread'); return th; }
  if (name === 'agent_session_reply') {
    if (!th) throw new Error('No such thread');
    th.messages.push({ id: `m${Date.now()}`, author: 'alex', authorName: 'Алекс', agent: false, body: a.body, pr: null, mentions: [], files: [], createdAt: now(), editedAt: null });
    th.lastMessageAt = now();
    return th;
  }
  if (name === 'agent_session_start') {
    if (!agentsList.some((x) => x.agent && x.key === String(a.agent).toLowerCase())) throw new Error('No such agent: agents_list names them');
    const id = `t${Date.now()}`, n = Math.max(...state.threads.map((t) => t.number)) + 1;
    const job = { id: `j${id}`, number: n, threadId: id, messageId: null, agent: a.agent, model: a.model ?? null, status: 'queued', origin: 'mention', requestedBy: 'alex', approvedBy: null, result: null, pr: null, continuesPr: null, merge: null, mergeApprovedBy: null, step: null, stepAt: null, afterTurn: false, createdAt: now(), updatedAt: now() };
    const first = { id: `m${id}`, author: 'alex', authorName: 'Алекс', agent: false, body: `@${a.agent} ${a.task}`, pr: null, mentions: [a.agent], files: [], createdAt: now(), editedAt: null };
    const t = { id, number: n, channel: 'dev', title: a.title ?? String(a.task).slice(0, 60), first, replies: 0, lastMessageAt: now(), job, jobs: [job], messages: [first] };
    state.threads.unshift(t);
    return { ...t, existing: false };
  }
  if (name === 'agent_session_merge') {
    const job = th?.jobs.find((j) => j.id === a.job);
    if (!job?.pr || job.merge !== 'asked') throw new Error('This job has no pull request waiting for Merge');
    const summary = mergeSummary(th);
    if (!a.confirmation) { const c = `stub.${Date.now()}`; issued.add(c); return { done: false, waitingFor: "the admin's yes", summary, confirmation: c, expiresAt: new Date(Date.now() + 600000).toISOString() }; }
    if (!issued.has(a.confirmation) || a.approvedSummary !== summary) throw new Error('This confirmation does not match. Ask the admin again.');
    issued.delete(a.confirmation);
    job.merge = 'merged';
    return { done: true, result: { merged: true } };
  }
  throw new Error(`No tool named ${name}`);
}

createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'mcp-session-id' }); res.end(obj === undefined ? '' : JSON.stringify(obj)); };
    if (req.method === 'OPTIONS') return send(204);
    if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, { error: 'unauthorized', message: 'Sign in' });
    if (req.method !== 'POST') return send(405);
    const m = JSON.parse(body || '{}');
    if (m.method === 'initialize') { res.setHeader('mcp-session-id', 'stub'); return send(200, { jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'Пульт (stub)', version: '0' } } }); }
    if (m.id === undefined) return send(202);
    if (m.method === 'tools/list') return send(200, { jsonrpc: '2.0', id: m.id, result: { tools: TOOLS } });
    if (m.method === 'tools/call') {
      try { return send(200, { jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: JSON.stringify(run(m.params.name, m.params.arguments)) }] } }); }
      catch (e) { return send(200, { jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: JSON.stringify({ message: e.message }) }] } }); }
    }
    send(200, { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'no such method' } });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Пульт stub on http://127.0.0.1:${PORT}/mcp (token: ${TOKEN})`));
