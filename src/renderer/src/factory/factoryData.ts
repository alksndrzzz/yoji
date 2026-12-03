// FORK: the «Агенты» tab's data. Every call goes to «Пульт» through bridge.pult: in the app, the main process keeps the
// server's address and the token (src/main/pult.ts) and makes the call, so no token is ever in this window and Convex is
// not involved.
import { useCallback, useEffect, useRef, useState } from 'react';
import { unwrapList, type FactoryTool, type Mentionable, type MergeAnswer, type MorningSummary, type ThreadDetail, type ThreadSummary } from '../../../shared/factoryConsole';
import { bridge } from '../platform';

/** An answer the server refused: `status` 401 = not signed in. */
export class PultCallError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(tool: FactoryTool, args: Record<string, unknown> = {}): Promise<T> {
  const r = await bridge.pult.call(tool, args);
  if (!r.ok) throw new PultCallError(r.error, r.status);
  return r.value as T;
}

/** The saved server's address: undefined while reading, null when none is saved. */
export function usePultStatus(): { url: string | null | undefined; reload: () => void } {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const [n, setN] = useState(0);
  useEffect(() => {
    let stop = false;
    void bridge.pult.status().then((s) => !stop && setUrl(s?.url ?? null), () => !stop && setUrl(null));
    return () => void (stop = true);
  }, [n]);
  return { url, reload: useCallback(() => setN((x) => x + 1), []) };
}

export type Api = {
  start: (agent: string, task: string, model?: string) => Promise<ThreadDetail>;
  reply: (thread: string, body: string) => Promise<void>;
  read: (thread: string) => Promise<ThreadDetail>;
  merge: (thread: string, job: string, approval?: { confirmation: string; approvedSummary: string }) => Promise<MergeAnswer>;
  refresh: () => void;
};
export type Load<T> = { value: T | null; error: string | null; status: number; loading: boolean };

export const REFRESH_MS = 10_000;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const statusOf = (e: unknown) => (e instanceof PultCallError ? e.status : 0);

/** The list, the agents and the morning line, read again every 10 s while the window is visible and at once on `refresh`. */
export function useFactory(): { threads: Load<ThreadSummary[]>; agents: Mentionable[]; morning: MorningSummary | null; api: Api } {
  const [threads, setThreads] = useState<Load<ThreadSummary[]>>({ value: null, error: null, status: 0, loading: true });
  const [agents, setAgents] = useState<Mentionable[]>([]);
  const [morning, setMorning] = useState<MorningSummary | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const list = unwrapList<ThreadSummary>(await call('agent_sessions'));
        if (!stop) setThreads({ value: list, error: null, status: 0, loading: false });
      } catch (e) {
        if (!stop) setThreads((s) => ({ value: s.value, error: message(e), status: statusOf(e), loading: false }));
      }
      call<MorningSummary>('morning_summary').then((m) => !stop && setMorning(m), () => undefined);
    };
    void load();
    const iv = setInterval(() => void load(), REFRESH_MS);
    document.addEventListener('visibilitychange', load);
    return () => {
      stop = true;
      clearInterval(iv);
      document.removeEventListener('visibilitychange', load);
    };
  }, [tick]);

  useEffect(() => {
    call('agents_list').then((a) => setAgents(unwrapList<Mentionable>(a).filter((x) => x.agent)), () => undefined);
  }, []);

  const apiRef = useRef<Api>(null as unknown as Api);
  apiRef.current = {
    start: (agent, task, model) => call<ThreadDetail>('agent_session_start', { agent, task, ...(model?.trim() ? { model: model.trim() } : {}) }).then((t) => (refresh(), t)),
    reply: (thread, body) => call('agent_session_reply', { thread, body }).then(() => refresh()),
    read: (thread) => call<ThreadDetail>('agent_session_read', { thread }),
    merge: (thread, job, approval) => call<MergeAnswer>('agent_session_merge', { thread, job, ...(approval ?? {}) }).then((a) => (a.done && refresh(), a)),
    refresh,
  };
  return { threads, agents, morning, api: apiRef.current };
}
