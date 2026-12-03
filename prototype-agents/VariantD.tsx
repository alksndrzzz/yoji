// PROTOTYPE (throwaway) — D «Список и чат»: sessions by status on the left, the chat of the selected one on the right.
import { useState } from 'react';
import { agentsList, threads, morning, ago, Detail, checksLine, firstParagraph } from './fixture';
import { MergeBox, useMerge } from './shared';
import './d.css';

const name = (k: string) => agentsList.find((a) => a.key === k)?.name ?? k;
type G = 'need' | 'running' | 'queued' | 'done' | 'failed';
const groupOf = (t: Detail): G => { const j = t.job!; return j.merge === 'asked' || j.status === 'waiting' ? 'need' : j.status === 'running' ? 'running' : j.status === 'queued' ? 'queued' : j.status === 'failed' ? 'failed' : 'done'; };
const titles: Record<G, string> = { need: 'Ждут тебя', running: 'Работает', queued: 'В очереди', done: 'Готово', failed: 'Упало' };
const gist = (t: Detail) => t.job!.step ?? firstParagraph(t.job!.result) ?? '';

export default function VariantD() {
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).get('t') ?? 't2');
  const [shut, setShut] = useState<Record<string, boolean>>({ done: true });
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(false);
  const [pa, setPa] = useState('claude');
  const m = useMerge();
  const th = threads.find((x) => x.id === open)!;
  const j = th.jobs[0];
  const shown = threads.filter((t) => (t.title + t.job!.agent).toLowerCase().includes(q.toLowerCase()));
  const c = morning.here.counts;
  return (
    <div className={`d-root ${new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : ''}`}>
      <aside className="d-left">
        <div className="d-new"><input className="d-search" placeholder="Поиск по сессиям" value={q} onChange={(e) => setQ(e.target.value)} /><button className="d-newbtn" onClick={() => setPick(!pick)}>+ Новая сессия</button></div>
        {pick && <div className="d-pick"><small>Кому поручить работу</small><div className="d-pick-a">{agentsList.filter((a) => a.agent).map((a) => <button key={a.key} className={pa === a.key ? 'on' : ''} onClick={() => setPa(a.key)}>{a.name}</button>)}</div><input placeholder="Модель (необязательно), например opus или gpt-6-luna" /><input placeholder={`Задание для ${name(pa)}…`} /><button className="d-newbtn" onClick={() => setPick(false)}>Начать сессию</button></div>}
        <div className="d-morn">За ночь: {c.finds.sure + c.finds.maybe} находок, тикетов {c.tickets}; 4uchet: {morning.peer.counts.tickets}</div>
        <div className="d-scroll">
          {(['need', 'running', 'queued', 'done', 'failed'] as G[]).map((g) => {
            const list = shown.filter((t) => groupOf(t) === g);
            if (!list.length) return null;
            const closed = shut[g] && !q;
            return (
              <div key={g}>
                <button className={`d-gh ${g}`} onClick={() => setShut({ ...shut, [g]: !shut[g] })}><span className="ch">{closed ? '▸' : '▾'}</span><b>{titles[g]}</b><span className="ct">{list.length}</span></button>
                {!closed && list.map((t) => (
                  <button key={t.id} className={`d-row ${open === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
                    <span className={`d-ic ${g}`} />
                    <span className="d-mid">
                      <span className="d-t"><span className="tt">{t.title}</span>{g === 'need' && <span className="d-pill">Нужен ты</span>}</span>
                      <div className="d-am">{name(t.job!.agent)}{t.job!.model ? ` · ${t.job!.model}` : ''}</div><div className="d-gist">{gist(t)}</div>
                    </span>
                    <span className="d-r">{ago(t.lastMessageAt)}{t.job!.pr && <i>#{t.job!.pr.number}</i>}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>
      <section className="d-right">
        <div className="d-hd"><h1>{th.title}</h1><div><span className="d-tag">{name(j.agent)}</span>{j.model && <span>{j.model}</span>}<span>·</span><span className={j.status === 'running' ? 'd-live' : ''}>{titles[groupOf(th)]}</span><span>· тред #{th.number}</span></div></div>
        <div className="d-chat">
          {th.messages.map((x) => x.agent ? (
            <div key={x.id} className="d-m ag"><div className="who">{x.authorName} · {ago(x.createdAt)}</div><p>{x.pr ? firstParagraph(x.body) : x.body}</p>
              {x.pr && (
                <div className="pm-card"><div className="pm-card-h">#{x.pr.number} {x.pr.title}</div><div className="pm-card-m">{name(j.agent)}{j.model ? ` · ${j.model}` : ''}</div><p>{firstParagraph(x.body)}</p>{checksLine(x.body) && <p className="pm-checks">{checksLine(x.body)}</p>}
                  <MergeBox th={th} mode={m.state[th.id] ?? 'idle'} set={m.set} /></div>)}
            </div>
          ) : <div key={x.id} className="d-m me"><p>{x.body}</p></div>)}
          {j.step && <div className="d-m ag"><div className="who">{name(j.agent)} · {ago(j.stepAt!)}</div><p className="d-live">▸ {j.step}</p></div>}
        </div>
        <div className="d-composer"><textarea placeholder="Написать в сессию…" /><div className="d-cb"><select defaultValue={j.agent}>{agentsList.filter((a) => a.agent).map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select><button className="d-send">Отправить</button></div></div>
      </section>
    </div>
  );
}
