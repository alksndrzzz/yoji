// FORK: a small MCP client (Streamable HTTP, Bearer token) for «Пульт». It runs in the Electron main process, which keeps
// the URL and the token (src/main/pult.ts); the window only sends a tool name and its arguments and never sees the token.
// `fetchImpl` is injectable so the tests can talk to the dev stub.
import { FACTORY_TOOLS } from './factoryConsole';

const PROTOCOL = '2025-06-18';

/** A failed call: `status` is the HTTP status (401 = not signed in), 0 when the server could not be reached. */
export class PultError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export interface PultSettings { url: string; token: string }

/** Why a typed server address can't be used, or null. Only http(s); a plain-http address must be this computer or a private name. */
export function pultUrlProblem(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return 'Введите адрес сервера, например https://pult.example.ts.net:8444/';
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'Адрес должен начинаться с https://';
  if (u.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname) && !u.hostname.endsWith('.local')) return 'Без https: можно подключаться только к этому компьютеру';
  if (u.username || u.password) return 'Адрес без логина и пароля: токен вводится отдельно';
  return null;
}

type Fetch = typeof fetch;

async function rpc(url: string, headers: Record<string, string>, message: { id?: number; method: string; params?: unknown }, f: Fetch): Promise<{ result: any; session: string | null }> {
  let res: Response;
  try {
    res = await f(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', ...message }), signal: AbortSignal.timeout(60_000) });
  } catch (e) {
    throw new PultError(`Пульт не отвечает: ${e instanceof Error ? e.message : String(e)}`, 0);
  }
  if (res.status === 401) throw new PultError('Пульт: 401, не вошли. Проверьте токен в настройках Пульта', 401);
  const text = await res.text();
  if (!res.ok) throw new PultError(`Пульт ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`, res.status);
  if (message.id === undefined) return { result: null, session: res.headers.get('mcp-session-id') };
  const frames = (res.headers.get('content-type') ?? '').includes('text/event-stream') ? text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()) : [text];
  for (const frame of frames) {
    let body: any;
    try {
      body = JSON.parse(frame);
    } catch {
      continue;
    }
    if (body?.id !== message.id) continue;
    if (body.error) throw new PultError(`Пульт: ${body.error.message ?? 'запрос отклонён'}`, 400);
    return { result: body.result, session: res.headers.get('mcp-session-id') };
  }
  throw new PultError('Пульт прислал ответ, который не читается', 502);
}

/** One tool call on a fresh session: initialize, notify, tools/call. Only the tools the tab uses are allowed. */
export async function callPult(s: PultSettings, tool: string, args: Record<string, unknown> = {}, f: Fetch = fetch): Promise<unknown> {
  if (!(FACTORY_TOOLS as readonly string[]).includes(tool)) throw new PultError('Этого инструмента нет во вкладке «Агенты»', 400);
  const bad = pultUrlProblem(s.url);
  if (bad) throw new PultError(bad, 400);
  const headers: Record<string, string> = { Authorization: `Bearer ${s.token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': PROTOCOL };
  const init = await rpc(s.url, headers, { id: 1, method: 'initialize', params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'yoji', version: '1.0.0' } } }, f);
  if (init.session) headers['Mcp-Session-Id'] = init.session;
  await rpc(s.url, headers, { method: 'notifications/initialized' }, f);
  const { result } = await rpc(s.url, headers, { id: 2, method: 'tools/call', params: { name: tool, arguments: args } }, f);
  const text: string | undefined = result?.content?.find((c: any) => c?.type === 'text')?.text;
  if (result?.isError) {
    let message = text ?? 'запрос отклонён';
    try {
      message = (JSON.parse(text ?? '') as { message?: string }).message ?? message;
    } catch {
      /* the server's own words */
    }
    throw new PultError(message, 400);
  }
  if (result?.structuredContent) return result.structuredContent;
  try {
    return JSON.parse(text ?? '');
  } catch {
    throw new PultError('Пульт прислал ответ, который не читается', 502);
  }
}
