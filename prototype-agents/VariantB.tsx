// PROTOTYPE (throwaway) — B «Почта»: three panes (threads | reading | agents + merge), summary on top of the list.
import { useState } from 'react';
import { agentsList, threads, morning, ru, ago, Detail } from './fixture';
import { MergeCard, useMerge } from './shared';
import './b.css';

export default function VariantB() {
  const [open, setOpen] = useState('t1');
  const m = useMerge();
  const th = threads.find((x) => x.id === open)!;
  const j = th.jobs[0];
  const need = threads.filter((t) => t.job?.merge === 'asked').length;
  return (
    <div className="b-root">
      <nav className="b-list">
        <div className="b-sum">
          <div className="b-h">Утренняя сводка</div>
          <pre>{morning.here.text.replace('Overnight:', 'Claister, за ночь:')}</pre>
          <pre className="b-p">{morning.peer.text.replace('Overnight:', '4uchet, за ночь:')}</pre>
        </div>
        <div className="b-h b-pad">Треды <span>{need} ждут вас</span></div>
        {threads.map((t) => (
          <button key={t.id} className={`b-row ${open === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
            <span className={`b-ind ${t.job!.merge === 'asked' ? 'ask' : t.job!.status}`} />
            <span className="b-rt"><b>{t.title}</b><i>{t.job!.agent} · {t.job!.merge === 'asked' ? ru.merge.asked : ru.status[t.job!.status]}</i></span>
            <time>{ago(t.lastMessageAt)}</time>
          </button>
        ))}
      </nav>
      <main className="b-read">
        <div className="b-rh"><h1>{th.title}</h1><div>#{th.number} · {th.channel} · {j.agent}{j.model ? ` (${j.model})` : ''}</div></div>
        {j.step && <div className="b-live">Сейчас: {j.step}</div>}
        {th.messages.map((x) => <article key={x.id} className={x.agent ? 'b-ag' : ''}><header><b>{x.authorName}</b><time>{ago(x.createdAt)} назад</time></header><p>{x.body}</p>{x.pr && <a className="b-pr">PR #{x.pr.number} · {x.pr.title}</a>}</article>)}
        <div className="b-compose"><textarea placeholder="Написать в тред. @codex, @claude, @devin или @opencode — дать им следующее задание" /><button className="pm-btn pm-merge">Отправить</button></div>
      </main>
      <aside className="b-side">
        <div className="b-h">Агенты</div>
        {agentsList.filter((a) => a.agent).map((a) => {
          const mine = threads.filter((t) => t.job?.agent === a.key);
          const run = mine.find((t) => t.job?.status === 'running');
          return <div key={a.key} className="b-agent"><div className="b-an"><b>{a.name}</b><span className={run ? 'on' : ''}>{run ? 'работает' : mine.length ? `тредов: ${mine.length}` : 'свободен'}</span></div>{run && <div className="b-as">{run.job!.step}</div>}</div>;
        })}
        {(j.merge === 'asked' || j.merge === 'merged') && <><div className="b-h b-gap">Пулл-реквест</div><MergeCard th={th as Detail} mode={m.state[th.id] ?? 'idle'} set={m.set} /></>}
      </aside>
    </div>
  );
}
