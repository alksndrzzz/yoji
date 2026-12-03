// FORK: the «Агенты» tab's logic (src/shared/factoryConsole.ts).
import { describe, expect, it } from 'vitest';
import { ago, checksLine, firstParagraph, groupOf, groupThreads, morningLine, offersConsole, unwrapList, type FactoryJob, type MorningSummary, type ThreadSummary } from './factoryConsole';

const job = (o: Partial<FactoryJob>): FactoryJob => ({ id: 'j', number: 1, threadId: 't', agent: 'codex', model: null, status: 'done', result: null, pr: null, merge: null, step: null, stepAt: null, createdAt: '', updatedAt: '', ...o });
const thread = (id: string, at: string, j: FactoryJob | null, title = id): ThreadSummary => ({ id, number: 1, channel: 'dev', title, first: null, replies: 0, lastMessageAt: at, job: j });

describe('factory console', () => {
  it('offers the console only with both list tools', () => {
    expect(offersConsole(['agents_list', 'agent_sessions', 'x'])).toBe(true);
    expect(offersConsole(['agents_list'])).toBe(false);
  });
  it('groups a thread by its latest job: Merge or Run waiting first', () => {
    expect(groupOf(job({ status: 'done', merge: 'asked' }))).toBe('need');
    expect(groupOf(job({ status: 'waiting' }))).toBe('need');
    expect(groupOf(job({ status: 'running' }))).toBe('running');
    expect(groupOf(job({ status: 'queued' }))).toBe('queued');
    expect(groupOf(job({ status: 'failed' }))).toBe('failed');
    expect(groupOf(job({ status: 'cancelled' }))).toBe('done');
  });
  it('orders the groups, newest first, drops threads without a job and filters by the search', () => {
    const list = [thread('a', '2026-12-04T08:00:00Z', job({ status: 'done' })), thread('b', '2026-12-04T09:00:00Z', job({ status: 'done' })), thread('c', '2026-12-04T07:00:00Z', null), thread('d', '2026-12-04T06:00:00Z', job({ status: 'failed' }), 'Telegram')];
    expect(groupThreads(list).map((g) => [g.group, g.threads.map((t) => t.id)])).toEqual([['done', ['b', 'a']], ['failed', ['d']]]);
    expect(groupThreads(list, 'telegr').map((g) => g.group)).toEqual(['failed']);
  });
  it('reads a list from an array or from the one array an object wraps', () => {
    expect(unwrapList([1])).toEqual([1]);
    expect(unwrapList({ threads: [1, 2] })).toEqual([1, 2]);
    expect(unwrapList({ a: [1], b: [2] })).toEqual([]);
    expect(unwrapList(null)).toEqual([]);
  });
  it('takes the first paragraph and the Проверки line of an answer', () => {
    const text = 'Сделано.\n\nПроверки: lint зелёный.';
    expect(firstParagraph(text)).toBe('Сделано.');
    expect(checksLine(text)).toBe('Проверки: lint зелёный.');
    expect(checksLine('нет')).toBeNull();
  });
  it('words the age in Russian', () => {
    const now = Date.parse('2026-12-04T09:00:00Z');
    expect(ago('2026-12-04T08:55:00Z', now)).toBe('5 мин');
    expect(ago('2026-12-04T07:00:00Z', now)).toBe('2 ч');
    expect(ago('2026-12-01T09:00:00Z', now)).toBe('3 д');
  });
  it('writes the morning line in Russian, and says when the other edition did not answer', () => {
    const counts = { finds: { sure: 2, maybe: 3, bugs: 1, ideas: 4 }, bugThreads: 1, waiting: 2, tickets: 3 };
    const m: MorningSummary = { here: { edition: 'Claister', counts, text: '' }, peer: { edition: '4uchet', error: 'x' } };
    expect(morningLine(m)).toBe('За ночь. Claister: 5 находок, 1 баг-тред, ждут Run или Merge: 2, 3 тикета · 4uchet: не ответил');
    expect(morningLine({ ...m, peer: null })).not.toContain('4uchet');
  });
});
