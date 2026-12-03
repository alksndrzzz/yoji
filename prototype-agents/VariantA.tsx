// PROTOTYPE (throwaway) — A «Колонки»: a column per agent, thread drawer on the right.
import { useState } from 'react';
import { agentsList, threads, morning, ru, ago, Detail } from './fixture';
import { MergeCard, useMerge } from './shared';
import './a.css';

export default function VariantA() {
  const [open, setOpen] = useState('t1');
  const m = useMerge();
  const th = threads.find((x) => x.id === open)!;
  const mm = morning.here.counts;
  return (
    <div className="a-root">
      <header className="a-top">
        <div><b>Агенты</b><span className="a-sub"> · фабрика claister-hel1</span></div>
        <div className="a-morning">
          <span className="a-pill a-warn">ждут вас: {mm.waiting}</span>
          <span className="a-pill">находки: {mm.finds.sure + mm.finds.maybe}</span>
          <span className="a-pill">баги за сутки: {mm.bugThreads}</span>
          <span className="a-pill">тикеты: {mm.tickets}</span>
          <span className="a-pill a-peer">4uchet: тикетов {morning.peer.counts.tickets}, находок {morning.peer.counts.finds.sure}</span>
        </div>
      </header>
      <div className="a-body">
        <div className="a-cols">
          {agentsList.filter((a) => a.agent).map((a) => {
            const list = threads.filter((t) => t.job?.agent === a.key);
            const live = list.filter((t) => t.job?.status === 'running').length;
            return (
              <section key={a.key} className="a-col">
                <div className="a-colh"><span className={`a-dot ${live ? 'on' : ''}`} />{a.name}<span className="a-n">{live ? `${live} в работе` : 'свободен'}</span></div>
                {list.map((t) => (
                  <button key={t.id} className={`a-thread ${open === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
                    <div className="a-tt">#{t.number} {t.title}</div>
                    <div className="a-tm"><span className={`a-st s-${t.job!.status}`}>{t.job!.merge && t.job!.merge !== 'merged' ? ru.merge[t.job!.merge] : ru.status[t.job!.status]}</span> {ago(t.lastMessageAt)}</div>
                    {t.job!.step && <div className="a-step">{t.job!.step}</div>}
                  </button>
                ))}
                <button className="a-new">+ Дать работу</button>
              </section>
            );
          })}
        </div>
        <aside className="a-drawer"><Drawer th={th} m={m} /></aside>
      </div>
    </div>
  );
}
function Drawer({ th, m }: { th: Detail; m: ReturnType<typeof useMerge> }) {
  const j = th.jobs[0];
  return (
    <>
      <div className="a-dh"><div className="a-dn">Тред #{th.number} · {th.channel}</div><h2>{th.title}</h2>
        <div className="a-tm">{j.agent}{j.model ? ` · ${j.model}` : ''} · <span className={`a-st s-${j.status}`}>{ru.status[j.status]}</span></div></div>
      <div className="a-msgs">
        {th.messages.map((x) => <div key={x.id} className={`a-msg ${x.agent ? 'ag' : ''}`}><b>{x.authorName}</b> <span>{ago(x.createdAt)}</span><p>{x.body.split('\n\n')[0]}</p></div>)}
      </div>
      {j.step && <div className="a-steps"><div className="a-dn">Шаги</div><div className="a-stepl">{j.step}</div></div>}
      {j.merge === 'asked' || j.merge === 'merged' ? <MergeCard th={th} mode={m.state[th.id] ?? 'idle'} set={m.set} /> : null}
      <div className="a-reply"><input placeholder={`Ответить в тред, @${j.agent} для нового задания`} /><button className="pm-btn">Отправить</button></div>
    </>
  );
}
