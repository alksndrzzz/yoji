// PROTOTYPE (throwaway)
import { useState } from 'react';
import { Detail, checksLine, firstParagraph, mergeSummary } from './fixture';

export type MergeState = Record<string, 'idle' | 'ask' | 'merged'>;
export function useMerge() {
  const [s, set] = useState<MergeState>({});
  return { state: s, set: (id: string, v: MergeState[string]) => set((p) => ({ ...p, [id]: v })) };
}

/** Merge button: first call shows the summary card + confirmation, only a yes "merges" (mock). */
export function MergeBox({ th, mode, set, cls = '' }: { th: Detail; mode: string; set: (id: string, v: 'idle' | 'ask' | 'merged') => void; cls?: string }) {
  const j = th.jobs[0];
  if (!j.pr) return null;
  if (j.merge === 'merged' || mode === 'merged') return <div className={`pm-merged ${cls}`}>Влито: #{j.pr.number}</div>;
  if (j.merge !== 'asked') return null;
  if (mode === 'ask')
    return (
      <div className={`pm-confirm ${cls}`}>
        <div className="pm-confirm-h">Подтвердите слияние</div>
        <div className="pm-confirm-s">{mergeSummary(th)}</div>
        <div className="pm-confirm-n">Первый вызов ничего не влил. Влить только после вашего «да».</div>
        <div className="pm-row">
          <button className="pm-btn pm-yes" onClick={() => set(th.id, 'merged')}>Да, влить</button>
          <button className="pm-btn" onClick={() => set(th.id, 'idle')}>Отмена</button>
        </div>
      </div>
    );
  return <button className={`pm-btn pm-merge ${cls}`} onClick={() => set(th.id, 'ask')}>Merge #{j.pr.number}</button>;
}

/** The merge card of the Inbox: PR number+title, agent+model, first paragraph, "Проверки:" line. */
export function MergeCard({ th, mode, set }: { th: Detail; mode: string; set: (id: string, v: 'idle' | 'ask' | 'merged') => void }) {
  const j = th.jobs[0];
  return (
    <div className="pm-card">
      <div className="pm-card-h">#{j.pr?.number} {j.pr?.title}</div>
      <div className="pm-card-m">{j.agent}{j.model ? ` · ${j.model}` : ''}</div>
      <p>{firstParagraph(j.result)}</p>
      {checksLine(j.result) && <p className="pm-checks">{checksLine(j.result)}</p>}
      <MergeBox th={th} mode={mode} set={set} />
    </div>
  );
}
