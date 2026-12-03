// PROTOTYPE (throwaway). MOCK data shaped like the answers of «Пульт» tools
// (agents_list, agent_sessions, agent_session_read, morning_summary,
// agent_session_merge). Field names copied from Claister's admin MCP.
export type Mentionable = { key: string; name: string; agent: boolean };
export type Pr = { number: number; url: string; title: string };
export type Job = {
  id: string; number: number; threadId: string; messageId: string | null;
  agent: 'claude' | 'codex' | 'devin' | 'opencode'; model: string | null;
  status: 'waiting' | 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
  origin: 'mention' | 'support' | 'task' | 'ticket';
  requestedBy: string; approvedBy: string | null; result: string | null;
  pr: Pr | null; continuesPr: { number: number; url: string } | null;
  merge: 'asked' | 'approved' | 'merged' | 'refused' | null; mergeApprovedBy: string | null;
  step: string | null; stepAt: string | null; afterTurn: boolean; createdAt: string; updatedAt: string;
};
export type Message = {
  id: string; author: string; authorName: string; agent: boolean; body: string;
  pr: Pr | null; mentions: string[]; files: never[]; createdAt: string; editedAt: string | null;
};
export type Summary = {
  id: string; number: number; channel: 'dev' | 'support' | 'marketing' | 'ops'; title: string;
  first: Message | null; replies: number; lastMessageAt: string; job: Job | null;
};
export type Detail = Summary & { messages: Message[]; jobs: Job[] };

export const agentsList: Mentionable[] = [
  { key: 'claude', name: 'Claude', agent: true },
  { key: 'codex', name: 'Codex', agent: true },
  { key: 'devin', name: 'Devin', agent: true },
  { key: 'opencode', name: 'OpenCode', agent: true },
  { key: 'alex', name: 'Алекс', agent: false },
];

const d = (m: number) => new Date(Date.UTC(2026, 11, 4, 9, 0) - m * 60000).toISOString();
const pr = (n: number, t: string): Pr => ({ number: n, url: `https://github.com/alksndrzzz/claister/pull/${n}`, title: t });
const job = (o: Partial<Job> & Pick<Job, 'id' | 'number' | 'threadId' | 'agent' | 'status'>): Job => ({
  messageId: null, model: null, origin: 'mention', requestedBy: 'alex', approvedBy: null, result: null,
  pr: null, continuesPr: null, merge: null, mergeApprovedBy: null, step: null, stepAt: null,
  afterTurn: false, createdAt: d(120), updatedAt: d(5), ...o,
});
const msg = (id: string, author: string, authorName: string, agent: boolean, body: string, m: number, p: Pr | null = null): Message =>
  ({ id, author, authorName, agent, body, pr: p, mentions: [], files: [], createdAt: d(m), editedAt: null });

const j1 = job({ id: 'j1', number: 412, threadId: 't1', agent: 'codex', model: 'gpt-6-luna', status: 'done', merge: 'asked',
  pr: pr(381, 'Напоминание клиенту о недостающих документах в одном письме'),
  result: 'Напоминания по одному клиенту теперь уходят одним письмом со списком недостающих документов, а не по письму на документ.\n\nПроверки: lint, typecheck и 14 тестов зелёные; страницу открыл локально на 1440 и 390 px.', updatedAt: d(8) });
const j2 = job({ id: 'j2', number: 413, threadId: 't2', agent: 'claude', model: 'opus', status: 'running', step: 'Правлю tests/portal-upload.test.ts: добавляю случай с пустым файлом', stepAt: d(1), updatedAt: d(1) });
const j3 = job({ id: 'j3', number: 414, threadId: 't3', agent: 'devin', status: 'done', merge: 'asked', origin: 'support',
  pr: pr(383, 'Исправить сброс фильтра задач после обновления страницы'),
  result: 'Фильтр задач хранился только в состоянии компонента и терялся при обновлении. Теперь он в адресе страницы.\n\nПроверки: unit-тесты и смоук зелёные.', updatedAt: d(40) });
const j4 = job({ id: 'j4', number: 415, threadId: 't4', agent: 'opencode', model: 'opencode-go/kimi-k3.1-pro', status: 'failed', result: 'Не удалось собрать: typecheck падает в src/lib/telegram/file-check.ts (3 ошибки).', updatedAt: d(95) });
const j5 = job({ id: 'j5', number: 416, threadId: 't5', agent: 'codex', model: 'gpt-6-luna-mini', status: 'queued', updatedAt: d(2) });
const j6 = job({ id: 'j6', number: 409, threadId: 't6', agent: 'claude', model: 'sonnet', status: 'done', merge: 'merged', pr: pr(377, 'Страница тарифов 4uchet: цены в евро'), result: 'Готово и влито.', updatedAt: d(300) });

const t = (n: number, id: string, ch: Summary['channel'], title: string, first: Message, replies: number, last: number, j: Job): Detail => ({
  id, number: n, channel: ch, title, first, replies, lastMessageAt: d(last), job: j, jobs: [j],
  messages: [first],
});
export const threads: Detail[] = [
  t(131, 't1', 'dev', 'Одно письмо с напоминанием вместо нескольких', msg('m1', 'alex', 'Алекс', false, '@codex клиент получает по письму на каждый недостающий документ. Сделай одно письмо со списком.', 130), 3, 8, j1),
  t(132, 't2', 'dev', 'Пустой файл в портале клиента', msg('m2', 'alex', 'Алекс', false, '@claude клиент загрузил пустой файл и получил белую страницу. Покажи понятную ошибку.', 60), 2, 1, j2),
  t(133, 't3', 'support', 'Фильтр задач сбрасывается', msg('m3', 'agent:support', 'Поддержка', false, 'Тикет #88: фильтр «Мои задачи» пропадает после F5.', 200), 1, 40, j3),
  t(134, 't4', 'dev', 'Проверка файла из Telegram', msg('m4', 'alex', 'Алекс', false, '@opencode проверь, что фото из Telegram не падает без подписи.', 180), 2, 95, j4),
  t(135, 't5', 'marketing', 'Подпись к карусели про сроки', msg('m5', 'alex', 'Алекс', false, '@codex напиши три варианта подписи к карусели «факт или срок».', 20), 0, 2, j5),
  t(130, 't6', 'dev', 'Цены в евро на 4uchet.by', msg('m6', 'alex', 'Алекс', false, '@claude верни цены на странице тарифов в евро.', 600), 4, 300, j6),
];
const full: Record<string, Message[]> = {
  t1: [threads[0].messages[0],
    msg('m1a', 'agent:codex', 'Codex', true, 'Беру. Сначала смотрю, где собирается список напоминаний (src/lib/jobs/reminders.ts).', 120),
    msg('m1b', 'agent:codex', 'Codex', true, 'Готово. Один клиент получает одно письмо: заголовок, список документов, ссылка на портал. Тест на 3 документа и на 1 добавлен.', 10),
    msg('m1c', 'agent:codex', 'Codex', true, j1.result!, 8, j1.pr)],
};
threads[0].messages = full.t1;

export const summaries: Summary[] = threads.map(({ messages: _m, jobs: _j, ...s }) => s);

export const morning = {
  here: {
    edition: 'Claister',
    counts: { finds: { sure: 2, maybe: 3, bugs: 1, ideas: 4 }, bugThreads: 1, waiting: 2, tickets: 3 },
    text: 'Overnight:\n- New finds: 5 (sure 2, maybe 3; 1 bug, 4 ideas).\n- Support bug threads opened in 24 hours: 1.\n- Threads waiting for your Run or Merge: 2.\n- Support tickets waiting for the team: 3.',
  },
  peer: {
    edition: '4uchet',
    counts: { finds: { sure: 1, maybe: 0, bugs: 0, ideas: 1 }, bugThreads: 0, waiting: 0, tickets: 1 },
    text: 'Overnight:\n- New finds: 1 (sure 1, maybe 0; 0 bugs, 1 idea).\n- Support tickets waiting for the team: 1.',
  },
};

// agent_session_merge, first call: nothing is merged, a summary and a confirmation come back.
export const mergeSummary = (th: Detail) => {
  const j = th.jobs[0]; const p = j.pr!;
  return `Merge pull request #${p.number} "${p.title}" (${p.url}) of thread #${th.number} "${th.title}".`;
};
export const firstParagraph = (s: string | null) => (s ?? '').split('\n\n')[0];
export const checksLine = (s: string | null) => ((s ?? '').split('\n').find((l) => l.startsWith('Проверки:')) ?? null);
export const ru = {
  status: { waiting: 'ждёт Run', queued: 'в очереди', running: 'работает', done: 'готово', failed: 'упало', cancelled: 'отменено' } as Record<string, string>,
  merge: { asked: 'ждёт Merge', approved: 'вливается', merged: 'влито', refused: 'отклонено' } as Record<string, string>,
};
export const ago = (iso: string) => { const m = Math.round((Date.UTC(2026, 11, 4, 9, 0) - Date.parse(iso)) / 60000); return m < 60 ? `${m} мин` : m < 1440 ? `${Math.round(m / 60)} ч` : `${Math.round(m / 1440)} д`; };

// More of the conversation for the other threads (agent_session_read messages).
threads[1].messages.push(
  msg('m2a', 'agent:claude', 'Claude', true, 'Беру. Смотрю, как портал принимает файл: пустой файл проходит проверку типа и падает уже при чтении.', 55),
  msg('m2b', 'agent:claude', 'Claude', true, 'Нашёл: в src/app/api/portal/upload нет проверки на 0 байт. Добавляю её и понятную ошибку на русском, затем тест.', 20));
threads[2].messages.push(
  msg('m3a', 'agent:devin', 'Devin', true, j3.result!, 40, j3.pr));
threads[3].messages.push(
  msg('m4a', 'agent:opencode', 'OpenCode', true, j4.result!, 95));
threads[5].messages.push(msg('m6a', 'agent:claude', 'Claude', true, 'Готово и влито.', 300, j6.pr));
