import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Pause, Play, RefreshCw, X } from 'lucide-react';
import { APPS, MANDATE_TOOLS, MEMO_TASKS, agentById, type Agent, type Mode, type Tool } from '../data';
import { AppTile, Badge, Button, cx, LegendKey, LinkButton, MandateStrip, Panel, Person, Risk, Section, Segmented, Stat, Status, Tabs, Toggle } from '../ui/kit';
import { Columns } from '../ui/charts';
import { AgentMap, memoSetup, PARTS, PartPanel, type Part } from '../ui/AgentMap';
import { Seal } from '../ui/Seal';
import { AgentGovernance, AgentTests } from './AgentChecks';

export function AgentScreen() {
  const { id = '', tab = 'overview' } = useParams();
  const a = agentById(id);
  const navigate = useNavigate();
  const [paused, setPaused] = useState(a.status === 'paused');
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-8 pb-14 @max-[720px]/app:px-4">
        <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Seal name={a.name} hue={a.hue} size={68} working={a.status === 'working' && !paused} />
          <div className="min-w-0 flex-1 basis-72">
            <h1 className="text-title font-semibold">{a.name}</h1>
            <p className="text-ink2">{a.does}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink3">
              <Status status={paused ? 'paused' : a.status} /><Link to={`/agents/${a.id}/governance`} title="What its risk level asks for" className="rounded hover:opacity-80"><Risk level={a.risk} word /></Link><span>{a.version}, live</span><span className="flex items-center gap-1.5"><Person name={a.owner} size={18} />{a.owner}</span>
            </div>
          </div>
          <div className="flex gap-2"><Button icon={paused ? Play : Pause} onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</Button><LinkButton to="/tasks/fjordline" variant="primary">Give it a task</LinkButton></div>
        </header>
        <div className="mt-4 mb-6 border-b border-line">
          <Tabs value={tab} onChange={(t) => navigate(`/agents/${a.id}/${t}`)} items={[{ id: 'overview', label: 'Overview' }, { id: 'mandate', label: 'Mandate' }, { id: 'tests', label: 'Tests' }, { id: 'governance', label: 'Governance' }, { id: 'performance', label: 'Performance' }, { id: 'improve', label: 'Improve', count: 3 }, { id: 'tasks', label: 'Tasks' }, { id: 'access', label: 'Access' }]} />
        </div>
        {tab === 'mandate' ? <Mandate a={a} /> : tab === 'tests' ? <AgentTests a={a} /> : tab === 'governance' ? <AgentGovernance a={a} /> : tab === 'performance' ? <Performance a={a} /> : tab === 'improve' ? <Improve /> : tab === 'tasks' ? <AgentTasks a={a} /> : tab === 'access' ? <Access a={a} /> : <Overview a={a} />}
      </div>
    </div>
  );
}

function Overview({ a }: { a: Agent }) {
  const from = useSearchParams()[0].get('part');
  const [part, setPart] = useState<Part>(() => PARTS.find((p) => p === from) ?? 'tools');
  const [tools, setTools] = useState<Tool[]>(MANDATE_TOOLS);
  const first = memoSetup(tools), [model, setModel] = useState(first.model);
  const setup = { ...first, model, working: a.status === 'working' };
  const changed = JSON.stringify([tools, model]) !== JSON.stringify([MANDATE_TOOLS, first.model]);
  return (
    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-10 @max-[1180px]/app:grid-cols-1">
      <div>
        <AgentMap setup={setup} tools={tools} part={part} onPart={setPart} />
        {changed ? <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-askwash px-4 py-3"><span className="min-w-0 flex-1 basis-56"><b className="font-medium">You are editing a draft.</b> <span className="text-ink2">{a.version} stays live until two people sign.</span></span><LinkButton to="/agents/credit-memo/mandate">See the effect</LinkButton></div>
          : <p className="mt-4 text-sm text-ink3">Changes go to a draft.</p>}
      </div>
      <PartPanel setup={setup} part={part} tools={tools} setTools={setTools} setModel={setModel} />
    </div>
  );
}

const MODES: { value: Mode; label: string }[] = [{ value: 'alone', label: 'Alone' }, { value: 'limit', label: 'Up to' }, { value: 'ask', label: 'Asks' }, { value: 'never', label: 'Never' }];
const HELD_IF_ASKED: Record<string, number> = { t1: 412, t2: 398, t3: 406, t4: 371, t5: 19, t6: 160, t7: 16 };

function Mandate({ a }: { a: Agent }) {
  const [tools, setTools] = useState<Tool[]>(MANDATE_TOOLS);
  const set = (id: string, patch: Partial<Tool>) => setTools((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const changed = tools.filter((t, i) => t.mode !== MANDATE_TOOLS[i].mode || t.limit !== MANDATE_TOOLS[i].limit).length;
  const m = { alone: tools.filter((t) => t.mode === 'alone').length, ask: tools.filter((t) => t.mode === 'limit' || t.mode === 'ask').length, never: tools.filter((t) => t.mode === 'never').length };
  const limitOf = (t: Tool) => Number((t.limit ?? '0').replace(/\D/g, '')) || 0;
  const pauses = tools.reduce((n, t) => n + (t.mode === 'ask' ? HELD_IF_ASKED[t.id] ?? 0 : t.mode === 'limit' ? Math.round((HELD_IF_ASKED[t.id] ?? 0) * Math.max(0.04, Math.min(1, Math.exp(-limitOf(t) / 190000)))) : 0), 0);
  const groups = (['Reads', 'Changes data', 'Moves money'] as const).map((e) => ({ e, rows: tools.filter((t) => t.effect === e) }));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] gap-8 @max-[1180px]/app:grid-cols-1">
      <Panel>
        <div>
          {groups.map(({ e, rows }, gi) => (
            <div key={e} className={cx(gi > 0 && 'border-t border-line')}>
              <h2 className={cx('bg-sunken px-4 py-2 text-sm font-semibold', gi === 0 && 'rounded-t-xl')}>{e}<span className="ml-2 font-normal text-ink3">{e === 'Reads' ? 'Nothing changes' : e === 'Changes data' ? 'Writes, or contacts someone' : 'Off unless two people agree'}</span></h2>
              {rows.map((t) => (
                <div key={t.id} className="flex items-center gap-3 border-t border-line px-4 py-3 @max-[720px]/app:flex-wrap @max-[720px]/app:justify-end">
                  <AppTile of={APPS[t.app]} size={30} />
                  <div className="min-w-0 flex-1 @max-[720px]/app:basis-[calc(100%-42px)]"><p className={cx('truncate font-medium', t.mode === 'never' && 'text-ink3')}>{t.name}</p><p className="truncate text-sm text-ink3">{t.mode === 'ask' ? `Asks a ${(t.approver ?? 'team lead').toLowerCase()}` : t.mode === 'limit' ? `Above that, asks a ${(t.approver ?? 'team lead').toLowerCase()}` : t.plain}</p></div>
                  {t.mode === 'limit' && (
                    <label className="num flex h-8 w-[108px] items-center gap-1 rounded-lg border border-line2 bg-surface px-3 focus-within:border-brand"><span className="text-ink3">€</span><input value={t.limit ?? ''} onChange={(ev) => set(t.id, { limit: ev.target.value })} aria-label={`Limit for ${t.name}`} className="w-full min-w-0 bg-transparent font-medium outline-none" /></label>
                  )}
                  <Segmented size="sm" label={`${t.name}: authority`} value={t.mode} onChange={(mode) => set(t.id, { mode, limit: mode === 'limit' ? t.limit ?? '10,000' : t.limit })} options={e === 'Reads' ? MODES.filter((x) => x.value !== 'limit') : MODES} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Panel>

      <aside className="space-y-8">
        <section>
          <h2 className="text-lg font-semibold">{changed ? 'Your draft' : `Live since ${a.updated.slice(0, 11).trim()}`}</h2>
          <div className="mt-3"><MandateStrip mandate={m} legend height={12} /></div>
        </section>
        <section className="border-t border-line pt-5">
          <h2 className="text-lg font-semibold">On last month’s 412 tasks</h2>
          <p className="mt-1 text-ink2">It would have stopped to ask <b className="num font-semibold text-ink">{pauses.toLocaleString('en')}</b> times, about <b className="num font-semibold text-ink">{Math.max(1, Math.round(pauses / 22))}</b> each working day.</p>
        </section>
        <section className="border-t border-line pt-5">
          <h2 className="text-lg font-semibold">Always applies</h2>
          <ul className="mt-2 space-y-2 text-ink2">
            {['Stops if a sanctions check is missing', 'Hides personal numbers from the model', 'Pauses after 3 failed calls in a row'].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-allow" />{x}</li>)}
          </ul>
          <Link to={`/agents/${a.id}/governance`} className="mt-2 inline-block text-sm font-medium text-brandink hover:underline">Everything it is held to</Link>
        </section>
        <section className="border-t border-line pt-5">
          <Button variant="primary" className="w-full" disabled={!changed}>{changed ? `Send ${changed} ${changed === 1 ? 'change' : 'changes'} for review` : 'No changes to review'}</Button>
          {changed > 0 && <Button variant="ghost" className="mt-1.5 w-full" onClick={() => setTools(MANDATE_TOOLS)}>Discard</Button>}
          <p className="mt-2 text-sm text-ink3">A second person signs every change.</p>
        </section>
      </aside>
    </div>
  );
}

const DAYS = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.UTC(2026, 10, 18 + i)); return `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}`; });
const DONE_ALONE = [11, 13, 12, 3, 2, 14, 12, 13, 15, 11, 2, 3, 12, 14, 13, 15, 16, 3, 2, 17, 15, 18, 16, 17, 3, 2, 18, 19, 17, 6];
const ASKED = [6, 4, 5, 1, 0, 4, 5, 3, 4, 5, 1, 0, 4, 3, 3, 4, 4, 1, 0, 2, 3, 2, 3, 2, 0, 1, 2, 2, 3, 1];

function Performance({ a }: { a: Agent }) {
  const [range, setRange] = useState<'30' | '90'>('30');
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <Stat label="Tasks" value={a.tasks.toLocaleString('en')} delta="+18%" />
          <Stat label="Finished without help" value="81%" delta="+9 pts" good />
          <Stat label="Time to memo" value="31 min" delta="−14 min" good />
          <Stat label="Officer changed the outcome" value="2.4%" delta="−0.6 pts" good />
          <Stat label="Tokens per task" value="233K" delta="+4%" good={false} />
        </div>
        <Segmented size="sm" label="Range" value={range} onChange={setRange} options={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
      </div>
      <Section title="Tasks a day" action={<span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink2"><LegendKey c="auth-alone">Finished alone</LegendKey><LegendKey c="auth-ask">Asked a person</LegendKey><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ink2" />Agent changed</span></span>}>
        <Columns labels={DAYS} series={[DONE_ALONE, ASKED]} names={['Finished alone', 'Asked a person']} authority={['alone', 'ask']} max={24} height={200} marks={{ 8: 'v12: new policy document', 19: 'v13: limit raised to €250,000', 28: 'v14: shorter memos' }} />
      </Section>
      <div className="grid grid-cols-2 gap-10 @max-[900px]/app:grid-cols-1">
        <Section title="What it spends time on">
          <table className="num col-r2 col-r3 col-r4 w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
            <thead><tr><th>Kind of task</th><th>Tasks</th><th>Alone</th><th>Tokens each</th></tr></thead>
            <tbody>{[['Working capital', 186, '84%', '210K'], ['Equipment finance', 121, '88%', '185K'], ['Limit increase', 74, '79%', '160K'], ['Property backed', 31, '42%', '690K']].map((r) => <tr key={r[0]}><td className="font-medium">{r[0]}</td>{r.slice(1).map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
          </table>
        </Section>
        <Section title="Why it asked">
          <table className="num col-r2 col-r3 col-r4 w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
            <thead><tr><th>Reason</th><th>Times</th><th>Approved</th></tr></thead>
            <tbody>{[['Offer above its limit', 43, '95%'], ['Email to the applicant', 19, '100%'], ['Sending for signature', 16, '94%']].map((r) => <tr key={r[0]}><td className="font-medium">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
          </table>
        </Section>
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  { id: 's1', title: 'Ask for the inventory list on day one', found: 'In 23 of 41 seasonal cases it asked for the inventory list two days late.', before: 'Ask for the latest accounts and ownership documents.', after: 'Ask for the latest accounts, ownership documents and, for seasonal businesses, a dated inventory list.', effect: 'Saves about 1.8 days per case', where: 'Instructions', tested: 39 },
  { id: 's2', title: 'Stop using the 2024 sector note', found: 'Eight memos quoted margins the 2026 note replaced.', before: 'Sector notes: seafood 2024', after: 'Sector notes: seafood 2026', effect: 'Would have avoided 8 corrections', where: 'Knowledge', tested: 39 },
  { id: 's3', title: 'Raise the offer limit to €300,000', found: 'Officers approved all 14 offers between €250,000 and €300,000 without changes.', before: 'Create a facility offer: up to €250,000', after: 'Create a facility offer: up to €300,000', effect: 'Changes its mandate, so two people must sign', where: 'Mandate', tested: 38 },
];

function Improve() {
  const [sel, setSel] = useState('s1');
  const [done, setDone] = useState<Record<string, string>>({});
  /** A suggestion tried on the 40 past cases, before anyone accepts it. */
  const [tried, setTried] = useState<Record<string, 'running' | 'done'>>({});
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const s = SUGGESTIONS.find((x) => x.id === sel)!;
  const tryIt = () => { setTried({ ...tried, [s.id]: 'running' }); timer.current = window.setTimeout(() => setTried((t) => ({ ...t, [s.id]: 'done' })), 1200); };
  return (
    <div>
      <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-8 @max-[1180px]/app:grid-cols-1">
        <ul className="space-y-1">
          {SUGGESTIONS.map((x) => (
            <li key={x.id}><button type="button" onClick={() => setSel(x.id)} aria-current={x.id === sel} className={cx('w-full rounded-xl px-4 py-3 text-left', x.id === sel ? 'bg-select' : 'hover:bg-sunken')}>
              <span className="block font-medium">{x.title}</span><span className="mt-1.5 flex items-center gap-2"><Badge tone={x.where === 'Mandate' ? 'ask' : 'neutral'}>{x.where}</Badge>{done[x.id] && <span className="text-sm text-ink3">{done[x.id]}</span>}</span>
            </button></li>
          ))}
        </ul>
        <div>
          <h2 className="text-2xl leading-6 font-semibold">{s.title}</h2>
          <p className="mt-2 max-w-[64ch] text-ink2">{s.found}</p>
          <div className="mt-5 overflow-hidden rounded-xl border border-line leading-[1.6]">
            <p className="flex gap-3 bg-neverwash px-4 py-3"><span aria-label="Removed" className="font-semibold text-never">−</span><span>{s.before}</span></p>
            <p className="flex gap-3 bg-allowwash px-4 py-3"><span aria-label="Added" className="font-semibold text-allow">+</span><span>{s.after}</span></p>
          </div>
          <p className="mt-4 font-medium">{s.effect}</p>
          <h3 className="mt-6 mb-1 font-semibold">Tasks behind this</h3>
          <ul className="border-t border-line">{['Brattvik Marine, limit increase', 'Sund & Søn Oysters, working capital', 'Lofoten Kelp, equipment finance'].map((t, i) => <li key={t} className="flex justify-between border-b border-line py-3"><Link to="/tasks/fjordline" className="hover:text-brandink">{t}</Link><span className="num text-sm text-ink3">{14 - i * 2} Dec 2026</span></li>)}</ul>
          <div className="mt-6 flex items-center gap-2">
            {done[s.id] ? <><span className="font-medium">{done[s.id]}</span><Button size="sm" variant="ghost" onClick={() => setDone(({ [s.id]: _, ...r }) => r)}>Undo</Button></> : (
              <><Button variant="primary" icon={Check} onClick={() => setDone({ ...done, [s.id]: s.where === 'Mandate' ? 'Sent to a second person' : 'Accepted for v15' })}>{s.where === 'Mandate' ? 'Send for review' : 'Accept'}</Button><Button disabled={tried[s.id] === 'running'} icon={tried[s.id] === 'running' ? RefreshCw : undefined} onClick={tryIt}>{tried[s.id] === 'running' ? 'Testing' : tried[s.id] ? 'Test again' : 'Test on past cases'}</Button><Button variant="ghost" icon={X} onClick={() => setDone({ ...done, [s.id]: 'Dismissed' })}>Dismiss</Button></>
            )}
          </div>
          {tried[s.id] === 'done' && <p role="status" className="rise mt-3 flex items-center gap-2 text-ink2"><Check size={16} className="shrink-0 text-allow" /><span><b className="num font-medium text-ink">{s.tested} of 40</b> past cases right with this change. Today it gets 38.</span></p>}
        </div>
      </div>
    </div>
  );
}

function AgentTasks({ a }: { a: Agent }) {
  const [show, setShow] = useState<'all' | 'asked' | 'alone'>('all');
  const days = MEMO_TASKS.map((d) => ({ ...d, rows: d.rows.filter((t) => show === 'all' || (show === 'asked') === Boolean(t.asked)) })).filter((d) => d.rows.length);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented size="sm" label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All' }, { value: 'asked', label: 'Asked a person' }, { value: 'alone', label: 'Finished alone' }]} />
        <span className="num text-sm text-ink3">{a.tasks.toLocaleString('en')} tasks in 30 days</span>
      </div>
      <div className="scroll">
        <table className="num w-full min-w-[820px] text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-4">
          <colgroup>{['34%', '15%', '20%', '11%', '9%', '11%'].map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
          <thead><tr>{['Task', 'Result', 'Why it asked', 'Time', 'Tokens', 'Tests passed'].map((h) => <th key={h} className="h-9 pr-4 text-sm font-medium text-ink3">{h}</th>)}</tr></thead>
          {days.map((d) => (
            <tbody key={d.day}>
              <tr><th colSpan={6} scope="rowgroup" className="rounded-lg bg-select px-3 py-1.5 text-sm font-semibold">{d.day}<span className="ml-2 font-normal text-ink3">{show === 'all' ? `${d.rows.length} of ${d.total} shown` : ''}</span></th></tr>
              {d.rows.map((t, i) => (
                <tr key={t.title} className={cx(i === 0 && '[&>td]:border-t-0')}>
                  <td><Link to="/tasks/fjordline" className="flex items-baseline gap-3 pl-3 hover:text-brandink"><span className="w-10 shrink-0 text-sm text-ink3">{t.at}</span><span><span className="block font-medium">{t.title}</span><span className="block text-sm text-ink3">{t.what}</span></span></Link></td>
                  <td><Badge tone={t.tone}>{t.result}</Badge></td>
                  <td>{t.asked ? <LegendKey c="auth-ask">{t.asked}</LegendKey> : <span className="text-ink3"><LegendKey c="auth-alone">Finished alone</LegendKey></span>}</td>
                  <td className="text-ink2">{t.took}</td><td className="text-ink2">{t.tokens}</td>
                  <td className={cx(t.grade === '4 of 5' ? 'font-medium text-ask' : 'text-ink2')}>{t.grade}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

const SEES = [['Its instructions', 'The job description and rules it follows', true], ['Its mandate', 'What it does alone, asks about and never does', true], ['Its connections', 'Which systems it reads from and writes to', true], ['Other people’s tasks', 'Work started by someone else in the team', false]] as const;
const PLACES = [['AuraCrew', 'Everyone listed here', true], ['Business portal', 'Applicants see status, never the memo', true], ['Microsoft Teams', 'SME Lending channel', true], ['API', 'No keys issued', false]] as const;

function Access({ a }: { a: Agent }) {
  const [sees, setSees] = useState<boolean[]>(SEES.map((x) => x[2]));
  const [places, setPlaces] = useState<boolean[]>(PLACES.map((x) => x[2]));
  const [request, setRequest] = useState<'open' | 'given' | 'declined'>('open');
  const flip = (list: boolean[], i: number) => list.map((v, j) => (j === i ? !v : v));
  const edit: [string, string, string][] = [[a.owner, 'Owner', 'Answers for what it does'], ['Nils Aker', 'Editor', 'Can change drafts, not go live']];
  const use: [string, string, string][] = [['Elin Strand', 'Approver', 'Signs offers up to €750,000'], ['SME Lending, 24 people', 'Can use', 'Give it tasks and read results'], ['Anders Rehn', 'Can read', 'Results and audit trail only']];
  if (request === 'given') use.push(['Marek Olin', 'Can use', 'Until 31 Jan 2027']);
  const people = (rows: [string, string, string][]) => <ul className="border-t border-line">{rows.map(([n, r, w]) => <li key={n} className="flex items-center gap-3 border-b border-line py-3"><Person name={n} size={32} /><span><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{w}</span></span><span className="ml-auto text-ink2">{r}</span></li>)}</ul>;
  const switches = (rows: typeof SEES | typeof PLACES, on: boolean[], set: (v: boolean[]) => void) => <ul className="border-t border-line">{rows.map(([n, w], i) => <li key={n} className="flex items-center gap-3 border-b border-line py-3"><span className="min-w-0 flex-1"><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{w}</span></span><Toggle on={on[i]} onChange={() => set(flip(on, i))} label={n} /></li>)}</ul>;
  return (
    <div>
      {request === 'open' && (
        <div className="mb-8 flex flex-wrap items-center gap-3 rounded-xl bg-askwash px-4 py-3"><Person name="Marek Olin" size={28} /><span className="min-w-0 flex-1 basis-72"><b className="font-medium">Marek Olin asks to use {a.name} until 31 January.</b> <span className="text-ink2">Covering for SME Lending over the holidays.</span></span><Button size="sm" variant="primary" onClick={() => setRequest('given')}>Give access</Button><Button size="sm" onClick={() => setRequest('declined')}>Decline</Button></div>
      )}
      <div className="grid grid-cols-2 gap-x-12 gap-y-8 @max-[900px]/app:grid-cols-1">
        <div className="space-y-8">
          <Section title="Who can change it" action={<Button size="sm">Add people</Button>}>{people(edit)}</Section>
          <Section title="Who can use it">{people(use)}</Section>
        </div>
        <div className="space-y-8">
          <Section title="What its users can see">{switches(SEES, sees, setSees)}</Section>
          <Section title="Where it can be used">{switches(PLACES, places, setPlaces)}</Section>
        </div>
      </div>
    </div>
  );
}
