// FORK: the «Агенты» tab's logic: what «Пульт» (the factory's MCP server) answers, the groups of the list, the Russian
// words. Pure, so it is tested without a server (factoryConsole.test.ts). Field names are those of Claister's admin MCP
// tools (src/lib/admin/mcp/tools.ts), copied here, never invented.

/** The tools the tab calls: the Convex action refuses any other name. */
export const FACTORY_TOOLS = ['agents_list', 'agent_sessions', 'agent_session_read', 'agent_session_start', 'agent_session_reply', 'agent_session_merge', 'morning_summary'] as const;
export type FactoryTool = (typeof FACTORY_TOOLS)[number];

/** A server offers the console when it allows at least the two tools the list is drawn from. */
export const offersConsole = (tools: readonly string[]): boolean => tools.includes('agents_list') && tools.includes('agent_sessions');

export type Mentionable = { key: string; name: string; agent: boolean };
export type Pr = { number: number; url: string; title: string };
export type JobStatus = 'waiting' | 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
export interface FactoryJob {
  id: string; number: number; threadId: string; agent: string; model: string | null; status: JobStatus;
  result: string | null; pr: Pr | null; merge: 'asked' | 'approved' | 'merged' | 'refused' | null;
  step: string | null; stepAt: string | null; createdAt: string; updatedAt: string;
}
export interface FactoryMessage { id: string; author: string; authorName: string; agent: boolean; body: string; pr: Pr | null; createdAt: string }
export interface ThreadSummary { id: string; number: number; channel: string; title: string; first: FactoryMessage | null; replies: number; lastMessageAt: string; job: FactoryJob | null }
export type ThreadDetail = ThreadSummary & { messages: FactoryMessage[]; jobs: FactoryJob[] };
export interface MorningCounts { finds: { sure: number; maybe: number; bugs: number; ideas: number }; bugThreads: number; waiting: number; tickets: number }
export type MorningSummary = {
  here: { edition: string; counts: MorningCounts; text: string };
  peer: { edition: string; counts?: MorningCounts; error?: string } | null;
};
/** agent_session_merge: the first call answers with a summary and a confirmation; the second, with both, merges. */
export type MergeAnswer = { done: false; summary: string; confirmation: string; expiresAt?: string } | { done: true; result: unknown };

/** The answer of a tool that returns a list: the list itself, or the one array an object wraps it in. */
export function unwrapList<T>(answer: unknown): T[] {
  if (Array.isArray(answer)) return answer as T[];
  if (answer && typeof answer === 'object') {
    const arrays = Object.values(answer).filter(Array.isArray);
    if (arrays.length === 1) return arrays[0] as T[];
  }
  return [];
}

export type Group = 'need' | 'running' | 'queued' | 'done' | 'failed';
export const GROUPS: Group[] = ['need', 'running', 'queued', 'done', 'failed'];
export const GROUP_TITLE: Record<Group, string> = { need: 'Ждут тебя', running: 'Работает', queued: 'В очереди', done: 'Готово', failed: 'Упало' };

/** Where a thread sits: waiting for Run or Merge, or the status of its latest job. */
export function groupOf(job: Pick<FactoryJob, 'status' | 'merge'>): Group {
  if (job.merge === 'asked' || job.status === 'waiting') return 'need';
  if (job.status === 'running') return 'running';
  if (job.status === 'queued') return 'queued';
  if (job.status === 'failed') return 'failed';
  return 'done';
}

/** The factory's sessions by group, the newest first in each; threads without a factory job are not sessions. */
export function groupThreads(threads: ThreadSummary[], query = ''): { group: Group; threads: ThreadSummary[] }[] {
  const q = query.trim().toLowerCase();
  const sessions = threads
    .filter((t): t is ThreadSummary & { job: FactoryJob } => !!t.job)
    .filter((t) => !q || `${t.title} ${t.job.agent} ${t.job.model ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt));
  return GROUPS.map((group) => ({ group, threads: sessions.filter((t) => t.job && groupOf(t.job) === group) })).filter((g) => g.threads.length);
}

/** The first paragraph of a text. */
export const firstParagraph = (text: string | null | undefined): string => (text ?? '').split('\n\n')[0] ?? '';
/** The line starting «Проверки:» of an agent's answer, if it has one. */
export const checksLine = (text: string | null | undefined): string | null => (text ?? '').split('\n').find((l) => l.startsWith('Проверки:')) ?? null;
/** One line under a thread's title: what the agent does now, else its answer, else the first words. */
export const gist = (t: ThreadSummary): string => (t.job?.step ?? firstParagraph(t.job?.result)) || t.first?.body.split('\n')[0] || '';

/** How long ago, in Russian and short: «3 мин», «2 ч», «4 д». */
export function ago(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  return m < 1 ? 'сейчас' : m < 60 ? `${m} мин` : m < 1440 ? `${Math.round(m / 60)} ч` : `${Math.round(m / 1440)} д`;
}

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 100, b = n % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
};
const edition = (name: string, c: MorningCounts) => {
  const parts: string[] = [];
  const finds = c.finds.sure + c.finds.maybe;
  if (finds) parts.push(`${finds} ${plural(finds, 'находка', 'находки', 'находок')}`);
  if (c.bugThreads) parts.push(`${c.bugThreads} ${plural(c.bugThreads, 'баг-тред', 'баг-треда', 'баг-тредов')}`);
  if (c.waiting) parts.push(`ждут Run или Merge: ${c.waiting}`);
  if (c.tickets) parts.push(`${c.tickets} ${plural(c.tickets, 'тикет', 'тикета', 'тикетов')}`);
  return `${name}: ${parts.join(', ') || 'тихо'}`;
};
/** The one quiet line above the list, in Russian, from morning_summary's counts. */
export function morningLine(m: MorningSummary): string {
  const peer = m.peer ? (m.peer.counts ? edition(m.peer.edition, m.peer.counts) : `${m.peer.edition}: не ответил`) : '';
  return `За ночь. ${edition(m.here.edition, m.here.counts)}${peer ? ` · ${peer}` : ''}`;
}
