import { describe, expect, it } from 'vitest';
import { callPult, pultUrlProblem, PultError } from './pultClient';

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, ...init });

/** A fetch that answers like a tiny MCP server and records what it was sent. */
function server(tool: (name: string, args: unknown) => unknown, token = 't') {
  const seen: { auth: string | null; body: any }[] = [];
  const f = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const headers = new Headers(init.headers);
    seen.push({ auth: headers.get('authorization'), body });
    if (headers.get('authorization') !== `Bearer ${token}`) return new Response('', { status: 401 });
    if (body.method === 'initialize') return json({ jsonrpc: '2.0', id: body.id, result: {} }, { headers: { 'content-type': 'application/json', 'mcp-session-id': 's1' } });
    if (body.id === undefined) return new Response('', { status: 202 });
    return json({ jsonrpc: '2.0', id: body.id, result: tool(body.params.name, body.params.arguments) });
  }) as unknown as typeof fetch;
  return { f, seen };
}
const ok = (v: unknown) => ({ content: [{ type: 'text', text: JSON.stringify(v) }] });

describe('callPult', () => {
  it('opens a session, sends the Bearer token and returns the parsed answer', async () => {
    const { f, seen } = server((n, a) => ok({ n, a }));
    const r = await callPult({ url: 'https://pult.example.ts.net:8444/', token: 't' }, 'agent_session_reply', { thread: 'x', body: 'hi' }, f);
    expect(r).toEqual({ n: 'agent_session_reply', a: { thread: 'x', body: 'hi' } });
    expect(seen.map((s) => s.body.method)).toEqual(['initialize', 'notifications/initialized', 'tools/call']);
    expect(seen.every((s) => s.auth === 'Bearer t')).toBe(true);
  });
  it('says not signed in on 401', async () => {
    const { f } = server(() => ok(1), 'other');
    await expect(callPult({ url: 'https://p.example/', token: 't' }, 'agents_list', {}, f)).rejects.toMatchObject({ status: 401 });
  });
  it('turns a tool error into its message', async () => {
    const { f } = server(() => ({ isError: true, content: [{ type: 'text', text: JSON.stringify({ message: 'No such thread' }) }] }));
    await expect(callPult({ url: 'https://p.example/', token: 't' }, 'agent_session_read', { thread: 'z' }, f)).rejects.toThrow('No such thread');
  });
  it('refuses a tool the tab does not use, and reports an unreachable server as status 0', async () => {
    await expect(callPult({ url: 'https://p.example/', token: 't' }, 'delete_everything', {})).rejects.toBeInstanceOf(PultError);
    const down = (async () => { throw new Error('ECONNREFUSED'); }) as unknown as typeof fetch;
    await expect(callPult({ url: 'https://p.example/', token: 't' }, 'agents_list', {}, down)).rejects.toMatchObject({ status: 0 });
  });
  it('reads a server-sent-events answer', async () => {
    const f = (async (_u: string, init: RequestInit) => {
      const b = JSON.parse(String(init.body));
      if (b.id === undefined) return new Response('', { status: 202 });
      const r = b.method === 'initialize' ? {} : ok([1]);
      return new Response(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: b.id, result: r })}\n\n`, { headers: { 'content-type': 'text/event-stream' } });
    }) as unknown as typeof fetch;
    expect(await callPult({ url: 'https://p.example/', token: 't' }, 'agent_sessions', {}, f)).toEqual([1]);
  });
});

describe('pultUrlProblem', () => {
  it('accepts https and this computer, refuses the rest', () => {
    expect(pultUrlProblem('https://claister-hel1.tail84adc1.ts.net:8444/')).toBeNull();
    expect(pultUrlProblem('http://127.0.0.1:8460/mcp')).toBeNull();
    expect(pultUrlProblem('http://example.com/')).not.toBeNull();
    expect(pultUrlProblem('https://u:p@example.com/')).not.toBeNull();
    expect(pultUrlProblem('nonsense')).not.toBeNull();
  });
});
