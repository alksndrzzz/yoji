// FORK: the «Агенты» tab, variant D of the prototype Alex picked: the factory's sessions by status on the left, the chat of
// the open one on the right. Everything comes from «Пульт» through factoryData.ts. Merge never merges on one press: the
// first call returns a summary and a confirmation, the second, after «Да, влить», merges.
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { ago, checksLine, firstParagraph, gist, groupOf, groupThreads, GROUP_TITLE, morningLine, type FactoryJob, type FactoryMessage, type Group, type MergeAnswer, type ThreadDetail } from '../../../shared/factoryConsole';
import { bridge } from '../platform';
import { useFactory, usePultStatus, REFRESH_MS, type Api } from './factoryData';
import './factory.css';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function FactoryAgents(): ReactElement {
  const { url, reload } = usePultStatus();
  const [editing, setEditing] = useState(false);
  let body: ReactElement | null = null;
  if (url === null || editing) body = <Settings url={url ?? ''} onDone={() => (setEditing(false), reload())} onCancel={url ? () => setEditing(false) : undefined} />;
  else if (url) body = <Console onSettings={() => setEditing(true)} />;
  return <section className="view fa">{body}</section>;
}

/** The tab's own «Пульт» settings: the server's address and the token, kept on this computer only. */
function Settings({ url, onDone, onCancel }: { url: string; onDone: () => void; onCancel?: () => void }): ReactElement {
  const [address, setAddress] = useState(url);
  const [token, setToken] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const bad = await bridge.pult.save(address, token);
    setBusy(false);
    if (bad) setProblem(bad);
    else onDone();
  };
  return (
    <form className="fa-empty fa-set" onSubmit={(e) => (e.preventDefault(), void save())}>
      <b>{url ? 'Настройки Пульта' : 'Пульт не подключён'}</b>
      <p>Адрес и токен хранятся только на этом компьютере, в настройках приложения, и никуда больше не отправляются.</p>
      <label>Адрес сервера<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="https://…ts.net:8444/" autoComplete="off" spellCheck={false} /></label>
      <label>Токен<input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder={url ? 'Введите заново, чтобы заменить' : 'Токен доступа'} autoComplete="off" spellCheck={false} /></label>
      {problem ? <div className="fa-err" role="alert">{problem}</div> : null}
      <div className="fa-set-row">
        <button type="submit" className="fa-btn merge" disabled={busy || !address.trim() || !token.trim()}>Сохранить</button>
        {onCancel ? <button type="button" className="fa-btn" onClick={onCancel}>Отмена</button> : null}
        {url ? <button type="button" className="fa-btn" onClick={() => void bridge.pult.clear().then(onDone)}>Отключить</button> : null}
      </div>
    </form>
  );
}

const name = (key: string, agents: { key: string; name: string }[]) => agents.find((a) => a.key === key)?.name ?? key;

function Console({ onSettings }: { onSettings: () => void }): ReactElement {
  const { threads, agents, morning, api } = useFactory();
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [shut, setShut] = useState<Partial<Record<Group, boolean>>>({ done: true });
  const [picking, setPicking] = useState(false);
  const groups = groupThreads(threads.value ?? [], q);
  const first = groups.flatMap((g) => g.threads)[0]?.id ?? null;
  const current = open ?? first;
  return (
    <div className="fa-body">
      <aside className="fa-left">
        <div className="fa-top">
          <input className="fa-search" placeholder="Поиск по сессиям" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск по сессиям" />
          <button type="button" className="fa-new" onClick={() => setPicking((p) => !p)}>+ Новая сессия</button>
          <button type="button" className="fa-gear" onClick={onSettings} aria-label="Настройки Пульта" title="Настройки Пульта">⚙</button>
        </div>
        {picking ? <NewSession agents={agents} api={api} onStarted={(t) => (setPicking(false), setOpen(t.id))} /> : null}
        {morning ? <div className="fa-morn">{morningLine(morning)}</div> : null}
        <div className="fa-scroll">
          {threads.loading ? <div className="fa-note">Загрузка…</div> : null}
          {threads.error ? <div className="fa-note fa-err" role="alert">{threads.error}<button type="button" onClick={() => api.refresh()}>Повторить</button>{threads.status === 401 ? <button type="button" onClick={onSettings}>Настройки Пульта</button> : null}</div> : null}
          {!threads.loading && !threads.error && !groups.length ? <div className="fa-note">{q ? 'Ничего не нашлось' : 'Сессий пока нет. Нажмите «+ Новая сессия», чтобы дать агенту работу.'}</div> : null}
          {groups.map(({ group, threads: list }) => {
            const closed = shut[group] && !q;
            return (
              <div key={group}>
                <button type="button" className={`fa-gh ${group}`} aria-expanded={!closed} onClick={() => setShut({ ...shut, [group]: !shut[group] })}>
                  <span aria-hidden>{closed ? '▸' : '▾'}</span><b>{GROUP_TITLE[group]}</b><span className="ct">{list.length}</span>
                </button>
                {closed ? null : list.map((t) => (
                  <button key={t.id} type="button" className={`fa-row ${current === t.id ? 'sel' : ''}`} onClick={() => setOpen(t.id)}>
                    <span className={`fa-ic ${group}`} aria-hidden />
                    <span className="fa-mid">
                      <span className="fa-t"><span className="tt">{t.title}</span>{group === 'need' ? <span className="fa-pill">Нужен ты</span> : null}</span>
                      <span className="fa-am">{name(t.job!.agent, agents)}{t.job!.model ? ` · ${t.job!.model}` : ''}</span>
                      <span className="fa-gist">{gist(t)}</span>
                    </span>
                    <span className="fa-r">{ago(t.lastMessageAt)}{t.job!.pr ? <i>#{t.job!.pr.number}</i> : null}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>
      {current ? <Chat key={current} id={current} api={api} agents={agents} /> : <div className="fa-right fa-note">Выберите сессию слева</div>}
    </div>
  );
}

function NewSession({ agents, api, onStarted }: { agents: { key: string; name: string }[]; api: Api; onStarted: (t: ThreadDetail) => void }): ReactElement {
  const [agent, setAgent] = useState(agents[0]?.key ?? 'claude'), [model, setModel] = useState(''), [task, setTask] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true), setErr(null);
    try {
      onStarted(await api.start(agent, task.trim(), model));
    } catch (e) {
      setErr(errorText(e));
      setBusy(false);
    }
  };
  return (
    <div className="fa-pick">
      <small>Кому поручить работу</small>
      <div className="fa-pick-a">{agents.map((a) => <button type="button" key={a.key} className={agent === a.key ? 'on' : ''} onClick={() => setAgent(a.key)}>{a.name}</button>)}</div>
      <input placeholder="Модель (необязательно), например opus или gpt-6-luna" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Модель" />
      <input placeholder="Задание…" value={task} onChange={(e) => setTask(e.target.value)} aria-label="Задание" />
      {err ? <div className="fa-err" role="alert">{err}</div> : null}
      <button type="button" className="fa-new" disabled={busy || !task.trim()} onClick={() => void go()}>{busy ? 'Запускаю…' : 'Начать сессию'}</button>
    </div>
  );
}

function Chat({ id, api, agents }: { id: string; api: Api; agents: { key: string; name: string }[] }): ReactElement {
  const [th, setTh] = useState<ThreadDetail | null>(null), [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = false;
    const load = () => api.read(id).then((t) => !stop && (setTh(t), setErr(null)), (e) => !stop && setErr(errorText(e)));
    void load();
    const iv = setInterval(() => document.visibilityState !== 'hidden' && void load(), REFRESH_MS);
    return () => {
      stop = true;
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => void end.current?.scrollIntoView({ block: 'end' }), [th?.messages.length]);
  if (err && !th) return <div className="fa-right fa-note fa-err" role="alert">{err}</div>;
  if (!th) return <div className="fa-right fa-note">Загрузка…</div>;
  const job = th.jobs[th.jobs.length - 1] ?? th.job;
  const prMessages = new Set(th.messages.filter((m) => m.pr).map((m) => m.pr!.number));
  const loose = th.jobs.filter((j) => j.pr && j.merge === 'asked' && !prMessages.has(j.pr.number));
  return (
    <section className="fa-right">
      <header className="fa-hd">
        <h1>{th.title}</h1>
        <div><span className="fa-tag">{name(job?.agent ?? '', agents)}</span>{job?.model ? <span>{job.model}</span> : null}<span>·</span><span className={job?.status === 'running' ? 'fa-live' : ''}>{job ? GROUP_TITLE[groupOf(job)] : ''}</span><span>· тред #{th.number}</span></div>
      </header>
      <div className="fa-chat">
        {th.messages.map((m) => <Message key={m.id} m={m} th={th} api={api} />)}
        {loose.map((j) => <MergeCard key={j.id} th={th} job={j} api={api} />)}
        {job?.step ? <div className="fa-m ag"><div className="who">{name(job.agent, agents)}{job.stepAt ? ` · ${ago(job.stepAt)}` : ''}</div><p className="fa-live">▸ {job.step}</p></div> : null}
        {job?.status === 'failed' && job.result ? <div className="fa-m ag"><p className="fa-err">✕ {job.result}</p></div> : null}
        <div ref={end} />
      </div>
      <Composer th={th} agents={agents} api={api} onSent={() => api.read(id).then(setTh, () => undefined)} />
    </section>
  );
}

function Message({ m, th, api }: { m: FactoryMessage; th: ThreadDetail; api: Api }): ReactElement {
  if (!m.agent) return <div className="fa-m me"><p>{m.body}</p></div>;
  const job = m.pr ? th.jobs.find((j) => j.pr?.number === m.pr!.number) : undefined;
  return (
    <div className="fa-m ag">
      <div className="who">{m.authorName} · {ago(m.createdAt)}</div>
      <p>{m.pr ? firstParagraph(m.body) : m.body}</p>
      {job ? <MergeCard th={th} job={job} api={api} body={m.body} /> : null}
    </div>
  );
}

/** The merge card in the conversation: first call → summary, «Да, влить» → second call with the confirmation. */
function MergeCard({ th, job, api, body }: { th: ThreadDetail; job: FactoryJob; api: Api; body?: string }): ReactElement | null {
  const [ask, setAsk] = useState<Extract<MergeAnswer, { done: false }> | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [merged, setMerged] = useState(false);
  const pr = job.pr;
  if (!pr) return null;
  const text = body ?? job.result;
  const run = async (approval?: { confirmation: string; approvedSummary: string }) => {
    setBusy(true), setErr(null);
    try {
      const a = await api.merge(th.id, job.id, approval);
      if (a.done) (setMerged(true), setAsk(null));
      else setAsk(a);
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(false);
  };
  return (
    <div className="fa-card">
      <div className="fa-card-h">#{pr.number} {pr.title}</div>
      <div className="fa-card-m">{job.agent}{job.model ? ` · ${job.model}` : ''}</div>
      <p>{firstParagraph(text)}</p>
      {checksLine(text) ? <p className="fa-checks">{checksLine(text)}</p> : null}
      {merged || job.merge === 'merged' ? <div className="fa-merged">Влито: #{pr.number}</div> : job.merge !== 'asked' ? null : ask ? (
        <div className="fa-confirm">
          <div className="fa-confirm-h">Подтвердите слияние</div>
          <div className="fa-confirm-s">{ask.summary}</div>
          <div className="fa-confirm-n">Первый вызов ничего не влил. Влить только после вашего «да».</div>
          <div className="fa-row2">
            <button type="button" className="fa-btn yes" disabled={busy} onClick={() => void run({ confirmation: ask.confirmation, approvedSummary: ask.summary })}>Да, влить</button>
            <button type="button" className="fa-btn" disabled={busy} onClick={() => setAsk(null)}>Отмена</button>
          </div>
        </div>
      ) : <button type="button" className="fa-btn merge" disabled={busy} onClick={() => void run()}>Merge #{pr.number}</button>}
      {err ? <div className="fa-err" role="alert">{err}</div> : null}
    </div>
  );
}

function Composer({ th, agents, api, onSent }: { th: ThreadDetail; agents: { key: string; name: string }[]; api: Api; onSent: () => void }): ReactElement {
  const latest = th.jobs[th.jobs.length - 1]?.agent ?? agents[0]?.key ?? 'claude';
  const [text, setText] = useState(''), [agent, setAgent] = useState(latest), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true), setErr(null);
    try {
      await api.reply(th.id, /^@\S+/.test(body) ? body : `@${agent} ${body}`);
      setText('');
      onSent();
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(false);
  };
  return (
    <div className="fa-composer">
      <textarea placeholder="Написать в сессию…" aria-label="Сообщение" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && (e.preventDefault(), void send())} />
      {err ? <div className="fa-err" role="alert">{err}</div> : null}
      <div className="fa-cb">
        <select value={agent} onChange={(e) => setAgent(e.target.value)} aria-label="Агент">{agents.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select>
        <button type="button" className="fa-send" disabled={busy || !text.trim()} onClick={() => void send()}>Отправить</button>
      </div>
    </div>
  );
}
