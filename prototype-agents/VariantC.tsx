// PROTOTYPE (throwaway) — C «Штаб»: dark command centre. Agent tiles on top, "needs you" queue, terminal-like open thread.
import { useState } from 'react';
import { agentsList, threads, morning, ru, ago, checksLine, firstParagraph } from './fixture';
import { MergeBox, useMerge } from './shared';
import './c.css';

export default function VariantC() {
  const [open, setOpen] = useState('t1');
  const m = useMerge();
  const th = threads.find((x) => x.id === open)!;
  const j = th.jobs[0];
  const asks = threads.filter((t) => t.job?.merge === 'asked');
  const c = morning.here.counts;
  return (
    <div className="c-root">
      <div className="c-tiles">
        {agentsList.filter((a) => a.agent).map((a) => {
          const mine = threads.filter((t) => t.job?.agent === a.key);
          const run = mine.find((t) => t.job?.status === 'running');
          return (
            <div key={a.key} className={`c-tile ${run ? 'live' : ''}`}>
              <div className="c-tn">{a.name.toUpperCase()}<span>{run ? '● LIVE' : mine.length ? `${mine.length} тр.` : 'idle'}</span></div>
              <div className="c-ts">{run ? run.job!.step : mine[0] ? `последнее: #${mine[0].number} ${ru.status[mine[0].job!.status]}` : 'свободен'}</div>
              <div className="c-spark">{mine.map((t) => <i key={t.id} className={t.job!.status} />)}</div>
            </div>
          );
        })}
        <div className="c-tile c-morn">
          <div className="c-tn">УТРО<span>{morning.here.edition} + {morning.peer.edition}</span></div>
          <div className="c-big">{c.waiting}<small> ждут вас</small></div>
          <div className="c-ts">находок {c.finds.sure + c.finds.maybe} · багов {c.bugThreads} · тикетов {c.tickets + morning.peer.counts.tickets}</div>
        </div>
      </div>
      <div className="c-main">
        <section className="c-queue">
          <div className="c-h">Ждут вашего «да» · {asks.length}</div>
          {asks.map((t) => {
            const jj = t.job!;
            return (
              <div key={t.id} className={`c-q ${open === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
                <div className="c-qh">PR #{jj.pr!.number}<span>{jj.agent}{jj.model ? ` · ${jj.model}` : ''}</span></div>
                <div className="c-qt">{jj.pr!.title}</div>
                <div className="c-qp">{firstParagraph(jj.result)}</div>
                <div className="c-qc">{checksLine(jj.result)}</div>
                <div onClick={(e) => e.stopPropagation()}><MergeBox th={t} mode={m.state[t.id] ?? 'idle'} set={m.set} /></div>
              </div>
            );
          })}
          <div className="c-h c-gap">Остальные треды</div>
          {threads.filter((t) => t.job?.merge !== 'asked').map((t) => (
            <div key={t.id} className={`c-r ${open === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
              <span className={`c-b ${t.job!.status}`}>{ru.status[t.job!.status]}</span> #{t.number} {t.title}<time>{ago(t.lastMessageAt)}</time>
            </div>
          ))}
        </section>
        <section className="c-term">
          <div className="c-h">Тред #{th.number} · {th.channel} · {j.agent}</div>
          <h2>{th.title}</h2>
          <div className="c-log">
            {th.messages.map((x) => <div key={x.id} className="c-l"><span className={x.agent ? 'ag' : 'me'}>{x.agent ? x.authorName.toLowerCase() : 'вы'}</span> {x.body.split('\n\n')[0]}</div>)}
            {j.step && <div className="c-l"><span className="ag">{j.agent}</span> <em>▸ {j.step}</em></div>}
            {j.status === 'failed' && <div className="c-l err">✕ {j.result}</div>}
            {j.pr && <div className="c-l"><span className="ag">pr</span> #{j.pr.number} {j.pr.title}</div>}
          </div>
          <div className="c-in"><span>›</span><input placeholder={`@${j.agent} следующее задание…`} /><button className="c-send">Отправить</button></div>
        </section>
      </div>
    </div>
  );
}
