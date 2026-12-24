import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Check, ChevronDown, Clock, FileSpreadsheet, FileText, Hand, PanelRight, Pause, User, Workflow, Zap, type LucideIcon } from 'lucide-react';
import { APPS, TASKS, TASK_TONE, agentById } from '../data';
import { AgentName, AppTile, Badge, Button, cx, IconButton, LegendKey, LinkButton, Page, Person, SearchField, Segmented, Table, Tabs } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { BoneTable, Problem, Retry, useScreenState, withoutCounts } from '../ui/states';
import { TasksEmpty } from './Empty';

const HEAD = ['Task', 'Agent', 'Started by', 'Steps', 'State', 'Started'], COLS = ['32%', '18%', '17%', '8%', '12%', '13%'], WIDE = [2, 3, 4, 6];
/** What started a task: the icon says what kind of thing, the words say which one. */
const STARTERS: Record<string, LucideIcon> = { SmartFlow: Workflow, Trigger: Zap, Schedule: Clock };
function Starter({ from }: { from: string }) {
  const [kind, name] = from.includes(': ') ? from.split(': ') : ['Person', from];
  const Icon = STARTERS[kind] ?? User;
  return <span title={kind} className="flex items-center gap-2"><Icon size={16} className="shrink-0 text-ink3" /><span className="sr-only">{kind}: </span>{name[0].toUpperCase() + name.slice(1)}</span>;
}
export function TasksTable({ rows }: { rows: typeof TASKS }) {
  return (
    <Table head={HEAD} cols={COLS} wide={WIDE}>
      {rows.map((t) => (
        <tr key={t.id} className="hover:bg-sunken">
          <td><Link to="/tasks/fjordline" className="font-medium hover:text-brandink">{t.title}<span className="num hidden text-sm font-normal text-ink3 @max-[720px]/app:block">{agentById(t.agent).name}, {t.started.slice(-5)}</span></Link></td>
          <td><AgentName id={t.agent} size={22} /></td>
          <td className="text-ink2"><Starter from={t.from} /></td>
          <td className="num text-ink2">{t.steps}</td>
          <td><Badge tone={TASK_TONE[t.state]}>{t.state}</Badge></td>
          <td className="num text-sm whitespace-nowrap text-ink3">{t.started}</td>
        </tr>
      ))}
    </Table>
  );
}

export function TasksScreen() {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const { state, retry } = useScreenState();
  const states: Record<string, string | null> = { all: null, waiting: 'Waiting on you', working: 'Working', done: 'Done', stopped: 'Stopped' };
  const rows = TASKS.filter((t) => (!states[tab] || t.state === states[tab]) && t.title.toLowerCase().includes(q.toLowerCase()));
  if (state === 'empty') return <TasksEmpty />;
  return (
    <Page title="Tasks" sub="Every piece of work the crew has taken on, whoever or whatever started it."
      actions={<><SearchField placeholder="Search tasks" value={q} onChange={setQ} className="w-60" /><LinkButton to="/home" variant="primary">New task</LinkButton></>}
      tabs={<Tabs value={tab} onChange={setTab} items={withoutCounts([{ id: 'all', label: 'All', count: 8 }, { id: 'waiting', label: 'Waiting on you', count: 2 }, { id: 'working', label: 'Working', count: 2 }, { id: 'done', label: 'Done', count: 3 }, { id: 'stopped', label: 'Stopped', count: 1 }], !!state)} />}>
      {state === 'loading' ? <BoneTable what="tasks" head={HEAD} cols={COLS} rows={8} wide={WIDE} /> : state === 'error' ? (
        <div className="py-6"><Problem title="The task list did not load" still={['Agents are still working on their tasks', 'Anything waiting on you is also in your inbox']} actions={<><Retry onClick={retry} /><LinkButton to="/inbox">Open inbox</LinkButton></>} code="TL-4471, 17 Dec 09:40"><p>The server took too long to answer. This usually passes within a minute.</p></Problem></div>
      ) : rows.length ? <TasksTable rows={rows} /> : <p className="py-16 text-center text-ink3">No task matches that. Clear the search to see all of them.</p>}
    </Page>
  );
}

/** Lanes: one row per agent, so parallel work and handovers can be seen at once. Minutes from 09:12. */
const LANES: { id: string; bars: { from: number; to: number; label: string; hold?: boolean }[] }[] = [
  { id: 'credit-memo', bars: [{ from: 0, to: 3, label: 'Plans the work' }, { from: 13, to: 24, label: 'Writes the memo' }, { from: 24, to: 30, label: 'Holds for you', hold: true }] },
  { id: 'document-reader', bars: [{ from: 3, to: 12, label: 'Reads 4 documents' }] },
  { id: 'registry-lookup', bars: [{ from: 3, to: 7, label: 'Finds the owners' }] },
  { id: 'screening', bars: [{ from: 7, to: 10, label: 'Checks 7 people' }] },
];

const CALLS: { app: string; what: string; at: string; state: 'ok' | 'held' }[] = [
  { app: 'core', what: 'Create a facility offer', at: '09:36', state: 'held' },
  { app: 'salesforce', what: 'Update the application', at: '09:35', state: 'ok' },
  { app: 'bureau', what: 'Look up credit score', at: '09:26', state: 'ok' },
  { app: 'comply', what: 'Screen 4 owners, 3 directors', at: '09:19', state: 'ok' },
  { app: 'companies', what: 'Get ownership and filings', at: '09:16', state: 'ok' },
  { app: 'core', what: 'Read account turnover', at: '09:15', state: 'ok' },
];

export function TaskScreen() {
  const [side, setSide] = useState(true);
  const [tab, setTab] = useState<'crew' | 'files'>('crew');
  const [sent, setSent] = useState<string[]>([]);
  const [text, setText] = useState('');
  return (
    <div className="flex h-full">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-6 @max-[720px]/app:px-4">
          <h1 className="truncate text-lg font-semibold">Fjordline Seafood AS, €480,000 working capital</h1>
          <Badge tone="ask">Waiting on you</Badge>
          <div className="ml-auto flex items-center gap-1"><Button size="sm" variant="ghost" icon={Pause} className="@max-[720px]/app:hidden">Pause</Button><IconButton icon={PanelRight} label="Show or hide details" active={side} onClick={() => setSide(!side)} /></div>
        </header>
        <div className="scroll min-h-0 flex-1 [scrollbar-gutter:stable]">
          <div className="mx-auto max-w-[680px] space-y-6 px-6 py-8 @max-[720px]/app:px-4">
            <div className="flex items-center gap-2 text-sm text-ink3"><Workflow size={14} />Started by <Link to="/smartflows/sme-credit" className="font-medium text-brandink hover:underline">SME credit decision</Link> at 09:12 when the application arrived</div>

            <Message agent="credit-memo" at="09:15">
              <p>Fjordline wants a revolving facility to buy stock before the spring season. I have split the work so the checks run side by side.</p>
              <Steps label="3 agents, 14 tool calls, 9 minutes" />
            </Message>

            <Message agent="credit-memo" at="09:35">
              <p>I recommend lending the full amount.</p>
              <table className="num mt-3 w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_th]:pb-1.5 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
                <thead><tr><th>Test</th><th>Result</th><th>Policy</th><th><span className="sr-only">Outcome</span></th></tr></thead>
                <tbody>
                  {[['Cash flow to debt service', '1.62×', '1.25× or more', true], ['Equity ratio', '34%', '20% or more', true], ['Largest customer', '38%', '30% or less', false]].map(([a, b, c, ok]) => (
                    <tr key={a as string}><td className="font-medium">{a}</td><td>{b}</td><td className="text-ink3">{c}</td><td className="text-right">{ok ? <Badge tone="allow" icon={Check}>Met</Badge> : <Badge tone="ask">Needs a note</Badge>}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3">Its largest customer is above our guideline, so I added a yearly review and explained why in the memo.</p>
              <Link to="/artifacts/sme-pipeline" className="mt-3 flex w-fit items-center gap-3 rounded-xl border border-line bg-card px-3 py-3 hover:border-line2">
                <span className="grid size-9 place-items-center rounded-lg bg-brandwash text-brandink"><FileText size={20} /></span>
                <span><span className="block font-medium">Credit memo, Fjordline Seafood</span><span className="block text-sm text-ink3">6 pages, 31 sources linked</span></span>
              </Link>
            </Message>

            <div className="ml-11 rounded-xl border border-line2 bg-card @max-[720px]/app:ml-0">
              <div className="flex items-start gap-3 p-4">
                <Hand size={20} className="mt-0.5 shrink-0 text-ask" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Create a facility offer for €480,000</p>
                  <p className="text-sm text-ink3">Credit Memo may offer up to €250,000 alone. This needs a credit officer.</p>
                </div>
                <LinkButton to="/inbox?item=offer" variant="primary">Review</LinkButton>
              </div>
            </div>
            {sent.map((s) => <p key={s} className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-brandwash px-4 py-3">{s}</p>)}
          </div>
        </div>
        <form className="mx-auto w-full max-w-[680px] px-6 pb-5 @max-[720px]/app:px-4" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setSent([...sent, text.trim()]); setText(''); } }}>
          <div className="flex items-center gap-2 rounded-xl border border-line2 bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-brand">
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message Credit Memo" placeholder="Ask about the memo or change the task" className="h-8 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3" />
            <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid size-8 place-items-center rounded-lg bg-brand text-white disabled:bg-line2"><ArrowUp size={16} /></button>
          </div>
        </form>
      </section>

      {side && (
        <aside className="scroll w-[400px] shrink-0 border-l border-line bg-sunken @max-[1100px]/app:hidden">
          <div className="flex h-14 items-center border-b border-line px-5">
            <Segmented size="sm" label="Details" value={tab} onChange={setTab} options={[{ value: 'crew', label: 'Crew' }, { value: 'files', label: 'Files 5' }]} />
            <span className="num ml-auto text-sm text-ink3">28 min, 240K tokens</span>
          </div>
          {tab === 'crew' ? <CrewSide /> : <FilesSide />}
        </aside>
      )}
    </div>
  );
}

function Message({ agent, at, children }: { agent: string; at: string; children: ReactNode }) {
  const a = agentById(agent);
  return (
    <article className="flex gap-3">
      <Seal name={a.name} hue={a.hue} size={32} />
      <div className="min-w-0 flex-1"><p className="mb-1"><b className="font-semibold">{a.name}</b><span className="num ml-2 text-sm text-ink3">{at}</span></p>{children}</div>
    </article>
  );
}

function Steps({ label }: { label: string }) {
  const [open, setOpen] = useState(true);
  const rows = [['document-reader', 'read four documents and matched 212 fields to the accounts'], ['registry-lookup', 'found four owners and three directors'], ['screening', 'checked all seven and found no matches']];
  return (
    <div className="mt-3 rounded-xl border border-line bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-10 w-full items-center gap-2 px-4 text-left font-medium"><Check size={16} className="text-allow" />{label}<ChevronDown size={16} className={cx('ml-auto text-ink3 transition-transform', !open && '-rotate-90')} /></button>
      {open && <ul className="space-y-2 border-t border-line px-4 py-3">{rows.map(([id, t]) => <li key={id} className="flex items-center gap-3 text-ink2"><Seal name={agentById(id).name} hue={agentById(id).hue} size={20} /><span><b className="font-medium text-ink">{agentById(id).name}</b> {t}</span></li>)}</ul>}
    </div>
  );
}

function CrewSide() {
  const max = 30;
  return (
    <div className="px-5 py-5">
      <h2 className="font-semibold">Who did what, when</h2>
      <div className="mt-3 space-y-4">
        {LANES.map(({ id, bars }) => {
          const a = agentById(id);
          return (
            <div key={id}>
              <div className="flex items-center gap-2"><Seal name={a.name} hue={a.hue} size={18} /><span className="text-sm font-medium">{a.name}</span><span className="ml-auto truncate text-sm text-ink3">{bars[bars.length - 1].label}</span></div>
              <div className="relative mt-1.5 h-3 rounded-[3px] bg-line/60">
                {bars.map((b) => (
                  <span key={b.from} title={b.label} className={cx('absolute inset-y-0 rounded-[3px]', b.hold && 'auth-ask')}
                    style={{ left: `${(b.from / max) * 100}%`, width: `calc(${((b.to - b.from) / max) * 100}% - 2px)`, background: b.hold ? undefined : `oklch(var(--seal-l) var(--seal-c) ${a.hue})` }} />
                ))}
              </div>
            </div>
          );
        })}
        <div className="num flex justify-between text-xs text-ink3"><span>09:12</span><span>09:22</span><span>09:32</span><span>Now</span></div>
        <LegendKey c="auth-ask"><span className="text-sm text-ink2">Waiting for a person</span></LegendKey>
      </div>
      <h2 className="mt-8 font-semibold">Tool calls</h2>
      <ul className="mt-2">
        {CALLS.map((c) => (
          <li key={c.what} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
            <AppTile code={APPS[c.app].code} hue={APPS[c.app].hue} size={28} />
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.what}</span><span className="block text-sm text-ink3">{APPS[c.app].name}, {c.at}</span></span>
            {c.state === 'held' ? <Badge tone="ask" icon={Hand}>Held</Badge> : <Check size={16} className="text-allow" aria-label="Done" />}
          </li>
        ))}
      </ul>
      <Link to="/audit" className="mt-3 inline-block text-sm font-medium text-brandink hover:underline">See the full record</Link>
    </div>
  );
}

function FilesSide() {
  const files = [['Credit memo, Fjordline Seafood', 'Written by Credit Memo'], ['Annual accounts 2025', 'From the applicant'], ['Management accounts, Oct 2026', 'From the applicant'], ['Owner and director list', 'Written by Registry Lookup'], ['Screening certificate', 'Written by Sanctions Screening']];
  return (
    <ul className="px-5 py-3">
      {files.map(([n, by], i) => (
        <li key={n} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
          {i % 2 ? <FileSpreadsheet size={20} className="text-ink3" /> : <FileText size={20} className="text-ink3" />}
          <span><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{by}</span></span>
        </li>
      ))}
      <li className="flex items-center gap-2 pt-4 text-sm text-ink3"><Person name="Jonas Feld" size={20} />Jonas Feld can see these files too</li>
    </ul>
  );
}
