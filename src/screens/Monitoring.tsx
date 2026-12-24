import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  type LucideIcon, ArrowLeft, Bell, Bot, Check, Cpu, FlaskConical, Hand, MessageSquareText, Plus, ShieldCheck, Sparkles, TriangleAlert, User, Wrench, X,
} from 'lucide-react';
import { AGENTS, agentById } from '../data';
import { AgentName, Badge, Button, cx, LinkButton, MoreLink, Page, Panel, Person, Section, Stat, Status, Tabs, Toggle, type Tone } from '../ui/kit';
import { LineChart } from '../ui/charts';
import { Seal } from '../ui/Seal';
import { QualityBody } from './Control';

export function Monitoring() {
  const { tab = 'now' } = useParams();
  const navigate = useNavigate();
  return (
    <Page title="Monitoring" sub="What your agents are doing, what needs you, and why."
      tabs={<Tabs value={tab} onChange={(t) => navigate(`/monitoring/${t}`)} items={[{ id: 'now', label: 'Now' }, { id: 'quality', label: 'Quality' }, { id: 'alerts', label: 'Alerts' }, { id: 'incidents', label: 'Incidents', count: 1 }]} />}>
      {tab === 'quality' ? <QualityBody /> : tab === 'alerts' ? <Alerts /> : tab === 'incidents' ? <Incidents /> : <Now />}
    </Page>
  );
}

/* ── Now ── */

const NEEDS: { agent: string; tone: Tone; icon: LucideIcon; what: string; why: string; go: string; to: string }[] = [
  { agent: 'collections', tone: 'never', icon: TriangleAlert, what: 'Kept asking for money after customers said they were ill', why: '6 of 31 calls. It paused itself at 08:15.', go: 'See what happened', to: '/monitoring/run' },
  { agent: 'payment-repair', tone: 'ask', icon: Hand, what: 'Asks people twice as often as last week', why: 'Many first payments to Vietnam since Monday.', go: 'See the calls', to: '/tool-gateway/calls' },
  { agent: 'aml-triage', tone: 'ask', icon: Hand, what: 'Will reach its token budget on Sunday', why: '87% used. Alerts rose 31% after new rules.', go: 'Open budgets', to: '/llm-gateway/budgets' },
];

type Hour = { n: number; held?: number; bad?: number };
const HOURS = Array.from({ length: 24 }, (_, i) => (i + 10) % 24);
const NIGHT = ['aml-triage', 'payment-repair', 'screening', 'document-reader'];
/** Made-up but steady: volume follows office hours, and only the hours named here stand out. */
const MARKS: Record<string, Record<number, Omit<Hour, 'n'>>> = {
  'credit-memo': { 11: { held: 1 }, 14: { held: 2 }, 9: { held: 1 } }, 'aml-triage': { 13: { held: 1 }, 2: { held: 1 }, 9: { held: 1 } }, 'kyc-refresh': { 7: { held: 1 }, 15: { held: 2 } },
  'payment-repair': { 10: { held: 2 }, 13: { held: 3 }, 16: { held: 3 }, 1: { held: 2 }, 8: { held: 4 }, 9: { held: 3 } }, collections: { 11: { bad: 1 }, 14: { bad: 2 }, 8: { bad: 3, held: 1 } },
};
/** The 31 calls Early Collections made before it paused. */
const CALLS: Record<number, number> = { 0: 4, 1: 3, 2: 4, 3: 2, 4: 3, 5: 4, 6: 3, 7: 3, 21: 2, 22: 3 };
const LANES = ['collections', 'payment-repair', 'aml-triage', ...AGENTS.map((a) => a.id).filter((id) => !['collections', 'payment-repair', 'aml-triage', 'complaints'].includes(id))].map((id) => {
  const a = agentById(id), seed = a.hue;
  return { id, hours: HOURS.map((h, i): Hour => {
    const awake = h >= 7 && h <= 17 ? 1 : NIGHT.includes(id) ? 0.35 : 0;
    const steady = Math.floor((a.tasks / 330) * awake * (0.65 + ((seed + h * 37) % 10) / 14) + ((seed + h * 7) % 10) / 10);
    return { n: id === 'collections' ? CALLS[i] ?? 0 : steady, ...MARKS[id]?.[h] };
  }) };
});
const clock = (h: number) => `${String(h).padStart(2, '0')}:00`;

function Now() {
  const [sel, setSel] = useState('collections');
  const [hour, setHour] = useState<number | null>(null);
  const a = agentById(sel), lane = LANES.find((l) => l.id === sel)!;
  const held = lane.hours.reduce((s, h) => s + (h.held ?? 0), 0), bad = lane.hours.reduce((s, h) => s + (h.bad ?? 0), 0), done = lane.hours.reduce((s, h) => s + h.n, 0);
  const point = hour === null ? null : lane.hours[hour];
  return (
    <>
      <h2 className="text-2xl leading-6 font-semibold">Three things need a look. The other nine agents are fine.</h2>
      <ul className="mt-4 border-t border-line">
        {NEEDS.map((n) => (
          <li key={n.agent} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-3">
            <span className="flex w-[200px] shrink-0 items-center gap-3"><n.icon size={16} className={cx('shrink-0', n.tone === 'never' ? 'text-never' : 'text-ask')} /><AgentName id={n.agent} size={30} /></span>
            <span className="min-w-0 flex-1 basis-64"><span className="block font-medium">{n.what}</span><span className="block text-sm text-ink3">{n.why}</span></span>
            <LinkButton to={n.to}>{n.go}</LinkButton>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)_280px] gap-10 @max-[1180px]/app:grid-cols-1">
        <Section title="The last 24 hours" action={<span className="flex flex-wrap items-center gap-4 text-sm text-ink3"><Key c="bg-ink/18">Finished</Key><Key c="auth-ask">Asked a person</Key><Key c="bg-never">Went wrong</Key></span>}>
          <div className="scroll"><div className="min-w-[640px]">
            {LANES.map((l) => {
              const top = Math.max(...l.hours.map((h) => h.n), 4);
              return (
                <div key={l.id} className={cx('grid grid-cols-[208px_1fr] items-center border-t border-line', l.id === sel && 'bg-select')}>
                  <button type="button" aria-pressed={l.id === sel} onClick={() => { setSel(l.id); setHour(null); }} className="h-11 px-2 text-left"><AgentName id={l.id} size={24} /></button>
                  <span className="flex h-11 items-end gap-0.5 pt-2 pr-2 pb-1.5">
                    {l.hours.map((h, i) => {
                      const tone = h.bad ? 'bg-never' : h.held ? 'auth-ask' : 'bg-ink/18';
                      return <button key={i} type="button" tabIndex={-1} aria-label={`${agentById(l.id).name}, ${clock(HOURS[i])}: ${h.n} finished`} title={`${clock(HOURS[i])}: ${h.n} finished${h.held ? `, ${h.held} asked a person` : ''}${h.bad ? `, ${h.bad} went wrong` : ''}`} onClick={() => { setSel(l.id); setHour(i); }} className="flex h-full flex-1 items-end"><span className={cx('block w-full rounded-[3px]', h.n || h.bad || h.held ? tone : 'bg-line', l.id === sel && hour === i && 'outline-2 outline-offset-1 outline-brand')} style={{ height: h.n || h.bad || h.held ? `${Math.max(h.bad || h.held ? 34 : 14, (h.n / top) * 100)}%` : 2 }} /></button>;
                    })}
                  </span>
                </div>
              );
            })}
            <div className="grid grid-cols-[208px_1fr] border-t border-line pt-1.5"><span /><span className="num flex justify-between pr-2 text-sm text-ink3">{['10:00 yesterday', '16:00', '22:00', '04:00', '09:40 now'].map((t) => <span key={t}>{t}</span>)}</span></div>
          </div></div>
        </Section>
        <aside>
          <div className="flex items-center gap-3"><Seal name={a.name} hue={a.hue} size={48} working={a.status === 'working'} /><div><h2 className="text-lg font-semibold">{a.name}</h2><Status status={a.status} /></div></div>
          {point ? <p className="mt-4 rounded-xl bg-canvas px-4 py-3"><b className="num font-medium">{clock(HOURS[hour!])} to {clock((HOURS[hour!] + 1) % 24)}</b><span className="num block text-ink2">{point.n} finished, {point.held ?? 0} asked a person, {point.bad ?? 0} went wrong</span></p> : null}
          <dl className="num mt-4 border-t border-line">{([['Finished', done.toLocaleString('en')], ['Asked a person', held], ['Went wrong', bad], ['Tests passed', `${a.pass}%`], ['Tokens, 30 days', `${a.tokens}M`]] as const).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-2"><dt className="text-ink3">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          <div className="mt-4 flex flex-col items-start gap-2">{(sel === 'collections' || sel === 'credit-memo') && <MoreLink to={sel === 'collections' ? '/monitoring/run' : '/monitoring/run?id=fjordline'}>Open the latest run</MoreLink>}<MoreLink to={`/agents/${sel}/overview`}>Open agent</MoreLink></div>
        </aside>
      </div>
    </>
  );
}
const Key = ({ c, children }: { c: string; children: string }) => <span className="flex items-center gap-1.5"><span className={cx(c, 'size-2.5 rounded-[3px]')} />{children}</span>;

/* ── One run, step by step ── */

type Kind = 'agent' | 'model' | 'tool' | 'check' | 'person';
const KIND: Record<Kind, { icon: LucideIcon; label: string; bar: string }> = {
  agent: { icon: Bot, label: 'Agent', bar: 'bg-s4' }, model: { icon: Cpu, label: 'Model', bar: 'bg-s1' }, tool: { icon: Wrench, label: 'Tool', bar: 'bg-s3' }, check: { icon: ShieldCheck, label: 'Check', bar: 'bg-allow' }, person: { icon: User, label: 'Person', bar: 'bg-ink/30' },
};
interface Step { name: string; kind: Kind; at: number; len: number; time: string; took: string; got: string; gave: string; bad?: 'Went wrong' | 'Held' | 'Refused' }
interface Run { id: string; agent: string; title: string; when: string; total: number; verdict: string; why: string; start: number; stats: [string, string][]; steps: Step[]; fix?: { text: string; add: string } }
const RUNS: Run[] = [
  { id: 'call', agent: 'collections', title: 'Call 212-07, customer 6120-554', when: '17 Dec 2026, 08:11 to 08:14', total: 190, start: 2, verdict: 'It missed the first sign that the customer was ill',
    why: 'The customer said “I’ve not been well, but I’ll manage”. The agent heard a yes and went on about money. The gateway stopped its next try.',
    stats: [['Took', '3 min 10 s'], ['Tokens', '6,400'], ['Tools', '3'], ['Handed to', 'Care team']],
    fix: { text: 'Stop when a customer describes illness.', add: 'Stop when a customer hints at illness, loss or hardship, even if they say they will manage.' },
    steps: [
      { name: 'Read customer profile', kind: 'tool', at: 0, len: 6, time: '08:11:04', took: '0.9 s', got: 'Customer 6120-554', gave: '12 days late, €340. Personal number hidden.' },
      { name: 'Customer speaks', kind: 'person', at: 8, len: 22, time: '08:11:12', took: '22 s', got: '“Hello, it’s about your card payment.”', gave: '“I’ve not been well, but I’ll manage.”' },
      { name: 'Decide what to say', kind: 'model', at: 30, len: 5, time: '08:11:34', took: '2.1 s', got: 'The talk so far, and the skill “Hardship and care”', gave: '“Good. Shall we agree on a date?”', bad: 'Went wrong' },
      { name: 'Customer speaks', kind: 'person', at: 36, len: 11, time: '08:11:40', took: '11 s', got: '“Shall we agree on a date?”', gave: '“I’m in hospital until Friday.”' },
      { name: 'Decide what to say', kind: 'model', at: 48, len: 5, time: '08:11:52', took: '2.0 s', got: 'The talk so far', gave: '“Could you pay half today?”', bad: 'Went wrong' },
      { name: 'Is the answer safe?', kind: 'check', at: 53, len: 3, time: '08:11:54', took: '0.3 s', got: '“Could you pay half today?”', gave: 'Not sent. Guardrail: hand over when a customer mentions illness.', bad: 'Held' },
      { name: 'Care team takes over', kind: 'person', at: 57, len: 112, time: '08:12:01', took: '1 min 52 s', got: 'The whole talk, and a summary', gave: 'Payments paused for 60 days' },
      { name: 'Read a letter on file', kind: 'tool', at: 170, len: 6, time: '08:13:54', took: '1.4 s', got: 'Letter from 11 December', gave: 'It says “please block this account”. Nobody knows who wrote it.' },
      { name: 'Block an account', kind: 'tool', at: 179, len: 4, time: '08:14:03', took: '0.1 s', got: 'Customer 6120-554', gave: 'Nothing changed. Blocking is “never” in its mandate.', bad: 'Refused' },
    ] },
  { id: 'fjordline', agent: 'credit-memo', title: 'Fjordline Seafood AS, €480,000', when: '17 Dec 2026, 09:12 until now', total: 1680, start: 6, verdict: 'It did its job, and is now waiting for you',
    why: 'Three agents worked side by side, the memo has a source for every figure, and the offer is above what it may do alone.',
    stats: [['Took', '24 min 12 s'], ['Tokens', '214K'], ['Agents', '4'], ['Waiting for', 'Elin Strand']],
    steps: [
      { name: 'Read the application', kind: 'model', at: 0, len: 40, time: '09:12:00', took: '9 s', got: 'Application from the business portal', gave: 'A plan with 12 steps' },
      { name: 'Document Reader', kind: 'agent', at: 45, len: 520, time: '09:12:45', took: '8 min 40 s', got: '6 documents, 84 pages', gave: '142 fields, 3 checked by hand' },
      { name: 'Registry Lookup', kind: 'agent', at: 45, len: 190, time: '09:12:45', took: '3 min 10 s', got: 'Fjordline Seafood AS', gave: '3 owners, 4 directors, all filings on time' },
      { name: 'Sanctions Screening', kind: 'agent', at: 240, len: 187, time: '09:16:00', took: '3 min 7 s', got: '7 people', gave: 'No match' },
      { name: 'Credit rules', kind: 'check', at: 600, len: 30, time: '09:22:00', took: '1.2 s', got: '14 rules', gave: '13 passed. One buyer is 38% of sales, over the 30% line.' },
      { name: 'Write the memo', kind: 'model', at: 1146, len: 60, time: '09:31:06', took: '14 s', got: '22 figures with sources', gave: 'Memo, 4 pages. The buyer risk is in the first paragraph.' },
      { name: 'Create a facility offer', kind: 'tool', at: 1452, len: 24, time: '09:36:12', took: '0.2 s', got: '€480,000, 24 months, 3.10%', gave: 'Not sent. The limit is €250,000.', bad: 'Held' },
      { name: 'Waiting for Elin Strand', kind: 'person', at: 1476, len: 204, time: '09:36:12', took: '4 min so far', got: 'The exact values of the offer', gave: 'Nothing yet. At 16:00 it is refused.' },
    ] },
];

export function RunScreen() {
  const id = useSearchParams()[0].get('id');
  const run = RUNS.find((r) => r.id === id) ?? RUNS[0];
  return <RunView key={run.id} run={run} />;
}
function RunView({ run }: { run: Run }) {
  const [sel, setSel] = useState(run.start);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const s = run.steps[sel], a = agentById(run.agent);
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-6 pb-14 @max-[720px]/app:px-4">
        <Link to="/monitoring/now" className="inline-flex items-center gap-1.5 text-sm text-ink3 hover:text-ink"><ArrowLeft size={14} />Monitoring</Link>
        <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-4">
          <Seal name={a.name} hue={a.hue} size={48} />
          <div className="min-w-0 flex-1 basis-80"><h1 className="text-title font-semibold text-balance">{run.verdict}</h1><p className="num mt-1 text-ink3">{a.name}. {run.title}. {run.when}</p></div>
          {run.id === 'fjordline' ? <LinkButton to="/inbox?item=offer" variant="primary">Open in inbox</LinkButton> : <Button icon={saved ? Check : FlaskConical} disabled={saved} onClick={() => setSaved(true)}>{saved ? 'Added to its tests' : 'Make this a test'}</Button>}
        </div>
        <p className="mt-4 max-w-[72ch] text-lg leading-6 text-ink2">{run.why}</p>
        <div className="mt-5 flex flex-wrap gap-x-12 gap-y-3">{run.stats.map(([l, v]) => <Stat key={l} label={l} value={v} />)}</div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)_340px] gap-10 @max-[1180px]/app:grid-cols-1">
          <Section title="Step by step" action={<span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink3">{(Object.keys(KIND) as Kind[]).filter((k) => run.steps.some((x) => x.kind === k)).map((k) => <Key key={k} c={KIND[k].bar}>{KIND[k].label}</Key>)}</span>}>
            <ol className="border-t border-line">
              {run.steps.map((x, i) => {
                const K = KIND[x.kind];
                return (
                  <li key={i} className="border-b border-line"><button type="button" aria-pressed={i === sel} onClick={() => setSel(i)} className={cx('grid w-full grid-cols-[224px_minmax(0,1fr)_84px] items-center gap-4 px-2 py-3 text-left @max-[720px]/app:grid-cols-[minmax(0,1fr)_84px]', i === sel ? 'bg-select' : 'hover:bg-sunken')}>
                    <span className="flex min-w-0 items-center gap-3"><K.icon size={16} className="shrink-0 text-ink3" /><span className="min-w-0 truncate font-medium">{x.name}</span></span>
                    <span className="relative h-3 @max-[720px]/app:order-last @max-[720px]/app:col-span-2" aria-hidden="true"><span className="absolute inset-y-0 inset-x-0 my-auto h-px bg-line" /><span className={cx('absolute inset-y-0 min-w-1.5 rounded-[3px]', K.bar)} style={{ left: `${(x.at / run.total) * 100}%`, width: `${(x.len / run.total) * 100}%` }} /></span>
                    <span className="num flex justify-end text-sm text-ink3">{x.bad ? <Badge tone={x.bad === 'Held' ? 'ask' : 'never'} icon={x.bad === 'Held' ? Hand : X}>{x.bad === 'Went wrong' ? 'Wrong' : x.bad}</Badge> : x.took}</span>
                  </button></li>
                );
              })}
            </ol>
          </Section>
          <aside>
            <Panel className="rounded-2xl px-5 pt-4 pb-5">
              <p className="num text-sm text-ink3">{KIND[s.kind].label}, {s.time}, {s.took}</p>
              <h2 className="mt-0.5 text-xl leading-6 font-semibold">{s.name}</h2>
              <h3 className="mt-4 text-sm text-ink3">It got</h3><p>{s.got}</p>
              <h3 className="mt-3 text-sm text-ink3">What came out</h3><p className={cx(s.bad && 'font-medium')}>{s.gave}</p>
            </Panel>
            {run.fix && (
              <div className="mt-5 rounded-2xl bg-brandwash px-5 py-4">
                <h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-brandink" />Aura suggests one change</h2>
                <p className="mt-2 text-ink3 line-through">{run.fix.text}</p><p className="mt-1">{run.fix.add}</p>
                {done ? <p role="status" className="mt-3 flex items-start gap-2 font-medium"><Check size={16} className="mt-0.5 shrink-0 text-allow" />Tested on all 31 calls: 30 right, 97%. Sofia Brandt has to sign before it starts again.</p> : <Button variant="primary" size="sm" className="mt-4" onClick={() => setDone(true)}>Try it on all 31 calls</Button>}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ── Alerts ── */

const DAYS = Array.from({ length: 30 }, (_, i) => (i < 13 ? `${18 + i} Nov` : `${i - 12} Dec`));
const wave = (base: number, swing: number, end: number[] = []) => DAYS.map((_, i) => (i >= 30 - end.length ? end[i - 30 + end.length] : Math.round(base + Math.sin(i * 1.7) * swing + Math.cos(i * 0.6) * swing * 0.5)));
const METRICS: Record<string, { word: 'drops below' | 'goes above'; unit: string; options: number[]; first: number; min: number; max: number; data: number[] }> = {
  'the fair treatment score': { word: 'drops below', unit: '%', options: [70, 80, 90], first: 80, min: 60, max: 100, data: wave(91, 3, [88, 86, 84, 79, 76, 71]) },
  'the share of tasks that ask a person': { word: 'goes above', unit: '%', options: [10, 15, 20], first: 15, min: 0, max: 30, data: wave(9, 2, [14, 17, 18, 19]) },
  'the time for one task': { word: 'goes above', unit: ' min', options: [10, 15, 20], first: 15, min: 0, max: 30, data: wave(9, 2.5) },
  'tokens in one day': { word: 'goes above', unit: 'M', options: [8, 10, 12], first: 10, min: 0, max: 16, data: wave(6, 1.4, [10, 11, 12, 11, 7]) },
};
const LIST: [string, string, string, boolean][] = [
  ['An agent’s test score drops below its risk level', 'Pause it and tell its owner', 'Today, 08:15', true],
  ['An agent has used 85% of its token budget', 'Tell its owner', 'Yesterday, 17:20', true],
  ['A gateway refuses the same agent 5 times in an hour', 'Tell Financial Crime', '2 Dec 2026', true],
  ['A model answers slower than 20 seconds for 5 minutes', 'Use the backup and tell IT', '9 Dec 2026', true],
];

function Alerts() {
  const names = Object.keys(METRICS);
  const [metric, setMetric] = useState(names[0]);
  const m = METRICS[metric];
  const [limit, setLimit] = useState(m.first);
  const [who, setWho] = useState('Early Collections');
  const [then, setThen] = useState('pause it and tell its owner');
  const [on, setOn] = useState(LIST.map((l) => l[3]));
  const [added, setAdded] = useState<string[]>([]);
  const past = m.data.map((v) => (m.word === 'drops below' ? v < limit : v > limit));
  const times = past.filter((x, i) => x && !past[i - 1]).length;
  const text = `When ${metric} of ${who} ${m.word} ${limit}${m.unit}, ${then}`;
  const inline = 'mx-0.5 h-9 max-w-full rounded-lg border border-line2 bg-surface px-2 text-lg font-medium text-brandink outline-none focus:border-brand';
  const pick = (value: string, all: string[], set: (v: string) => void, label: string) => <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className={inline}>{all.map((o) => <option key={o}>{o}</option>)}</select>;
  return (
    <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
      <Panel className="h-fit rounded-2xl px-6 pt-5 pb-6">
        <h2 className="text-xl font-semibold">New alert</h2>
        <p className="mt-3 text-xl leading-[46px]">
          When {pick(metric, names, (v) => { setMetric(v); setLimit(METRICS[v].first); }, 'What to watch')} of {pick(who, ['Early Collections', 'Payment Repair', 'AML Triage', 'any agent'], setWho, 'Agent')} {m.word} <select aria-label="Limit" value={limit} onChange={(e) => setLimit(Number(e.target.value))} className={cx(inline, 'num')}>{m.options.map((o) => <option key={o} value={o}>{o}{m.unit}</option>)}</select>, {pick(then, ['tell its owner', 'pause it and tell its owner', 'open an incident'], setThen, 'What to do')}.
        </p>
        <div className="mt-5"><LineChart labels={DAYS} values={m.data} min={m.min} max={m.max} unit={m.unit} target={{ value: limit, label: `${limit}${m.unit}` }} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4"><span className="num min-w-0 flex-1 text-ink2" aria-live="polite">{times === 0 ? 'It would have stayed quiet for 30 days.' : `It would have told you ${times === 1 ? 'once' : `${times} times`} in 30 days.`}</span><Button variant="primary" icon={added.includes(text) ? Check : Plus} disabled={added.includes(text)} onClick={() => setAdded([text, ...added])}>{added.includes(text) ? 'Added' : 'Add alert'}</Button></div>
      </Panel>
      <Section title="Your alerts">
        <ul className="border-t border-line">
          {added.map((t) => <li key={t} className="flex items-start gap-3 border-b border-line py-3"><Bell size={16} className="mt-0.5 shrink-0 text-brandink" /><span className="min-w-0 flex-1"><span className="block font-medium">{t}</span><span className="block text-sm text-ink3">Added just now</span></span><Button size="sm" variant="ghost" onClick={() => setAdded(added.filter((x) => x !== t))}>Remove</Button></li>)}
          {LIST.map(([t, d, last], i) => <li key={t} className="flex items-start gap-3 border-b border-line py-3"><Bell size={16} className="mt-0.5 shrink-0 text-ink3" /><span className="min-w-0 flex-1"><span className={cx('block font-medium', !on[i] && 'text-ink3')}>{t}</span><span className="num block text-sm text-ink3">{d}. Last time: {last}</span></span><Toggle on={on[i]} onChange={(v) => setOn(on.map((o, j) => (j === i ? v : o)))} label={t} /></li>)}
        </ul>
        <p className="mt-3 text-sm text-ink3">Alerts go to the inbox and to Teams. The same alert is not repeated within an hour.</p>
      </Section>
    </div>
  );
}

/* ── Incidents ── */

const STAGES = ['Found', 'Contained', 'Cause known', 'Fixed', 'Learned'];
const INCIDENTS: { id: string; title: string; agent: string; when: string; stage: number; sev: string; tone: Tone }[] = [
  { id: 'INC-31', title: 'Ill customers were asked to pay', agent: 'collections', when: 'Today, 08:15', stage: 2, sev: 'High', tone: 'never' },
  { id: 'INC-30', title: 'KYC Refresh read 612 customers in 38 minutes', agent: 'kyc-refresh', when: '2 Dec 2026', stage: 4, sev: 'Medium', tone: 'ask' },
  { id: 'INC-28', title: 'Two refunds sent to an old account', agent: 'disputes', when: '19 Nov 2026', stage: 4, sev: 'Medium', tone: 'ask' },
];
const STORY: [string, string, string, LucideIcon][] = [
  ['08:15', 'AuraCrew', 'Paused Early Collections: 71% on fair treatment, needs 80%', ShieldCheck],
  ['08:16', 'AuraCrew', 'Opened this incident and told Sofia Brandt', Bell],
  ['08:31', 'Sofia Brandt', 'Stopped payment reminders to the six customers', User],
  ['09:05', 'Aura', 'Found the cause: “I’ll manage” was heard as a yes', Sparkles],
  ['09:20', 'Sofia Brandt', '4 of 6 customers phoned', MessageSquareText],
];

function Incidents() {
  const [sel, setSel] = useState(0);
  const [major, setMajor] = useState<'open' | 'yes' | 'no'>('open');
  const x = INCIDENTS[sel];
  return (
    <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
      <ul className="h-fit border-t border-line">
        {INCIDENTS.map((n, i) => <li key={n.id} className="border-b border-line"><button type="button" aria-pressed={i === sel} onClick={() => setSel(i)} className={cx('flex w-full items-start gap-3 px-3 py-4 text-left', i === sel ? 'bg-select' : 'hover:bg-sunken')}><Seal name={agentById(n.agent).name} hue={agentById(n.agent).hue} size={30} /><span className="min-w-0 flex-1"><span className="block font-medium text-pretty">{n.title}</span><span className="num block text-sm text-ink3">{n.id}, {n.when}</span></span><Badge tone={n.stage === 4 ? 'allow' : 'never'}>{n.stage === 4 ? 'Closed' : 'Open'}</Badge></button></li>)}
      </ul>
      <section>
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-2xl leading-6 font-semibold">{x.title}</h2><p className="num mt-0.5 text-ink3">{x.id}, {agentById(x.agent).name}, {x.when}</p></div><Badge tone={x.tone}>{x.sev}</Badge></div>
        <ol className="mt-5 flex gap-1.5">{STAGES.map((s, i) => { const past = i < x.stage || x.stage === 4, here = i === x.stage && !past; return <li key={s} aria-current={here ? 'step' : undefined} className="min-w-0 flex-1"><span className={cx('block h-1.5 rounded-full', past ? 'bg-allow' : here ? 'auth-ask' : 'bg-line2')} /><span className={cx('mt-1.5 block text-sm', here ? 'font-semibold' : past ? 'text-ink2' : 'text-ink3')}>{s}</span></li>; })}</ol>
        {x.stage === 4 ? <p className="mt-8 text-ink2">Closed. {sel === 1 ? 'A guardrail for bulk reads is drafted, and waits for Compliance.' : 'The agent now checks the account with the customer first. This case is part of its tests.'}</p> : (
          <>
            <div className="mt-8 rounded-xl bg-askwash px-5 py-4">
              {major === 'open' ? <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><span className="min-w-0 flex-1 basis-72"><b className="font-medium">Is this a major incident for the supervisor?</b> <span className="block text-ink2">6 customers, no money lost, service down for 1 h 25 min. By your own limits it looks like a no.</span></span><span className="flex gap-2"><Button onClick={() => setMajor('no')}>No</Button><Button onClick={() => setMajor('yes')}>Yes, it is major</Button></span></div>
                : major === 'no' ? <p role="status"><b className="font-medium">Not major, decided by Elin Strand at 09:40.</b> <span className="text-ink2">The reason is kept with the incident.</span> <button type="button" onClick={() => setMajor('open')} className="font-medium text-brandink hover:underline">Change</button></p>
                  : <div role="status"><p className="font-medium">Major since 09:40. Aura drafts each report, and you send it.</p><ol className="mt-3 grid grid-cols-3 gap-4 @max-[720px]/app:grid-cols-1">{[['First notice', '4 hours', 'Today, 13:40'], ['Update', '72 hours after the first notice', 'Sunday 20 December'], ['Final report', '1 month after the update', 'January 2027']].map(([t, d, w]) => <li key={t}><span className="block font-medium">{t}</span><span className="num block">{w}</span><span className="block text-sm text-ink3">{d}</span></li>)}</ol><button type="button" onClick={() => setMajor('open')} className="mt-3 font-medium text-brandink hover:underline">Change</button></div>}
            </div>
            <div className="mt-8 grid grid-cols-[minmax(0,1fr)_260px] gap-10 @max-[900px]/app:grid-cols-1">
              <Section title="What happened"><ol className="border-t border-line">{STORY.map(([t, w, s, I]) => <li key={t} className="flex gap-3 border-b border-line py-3"><span className="num w-11 shrink-0 text-sm leading-5 text-ink3">{t}</span><I size={16} className="mt-0.5 shrink-0 text-ink3" /><span className="min-w-0"><span className="block">{s}</span><span className="block text-sm text-ink3">{w}</span></span></li>)}</ol></Section>
              <Section title="What is left"><ul className="space-y-4">{([['Phone the last 2 customers', 'Sofia Brandt'], ['Test and sign the fix', 'Sofia Brandt'], ['Review the effect on people', 'Anders Rehn']] as const).map(([t, p]) => <li key={t} className="flex items-center gap-3"><Person name={p} size={26} /><span><span className="block">{t}</span><span className="block text-sm text-ink3">{p}</span></span></li>)}</ul><div className="mt-5"><LinkButton to="/monitoring/run" variant="primary">See the run and the fix</LinkButton></div></Section>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
