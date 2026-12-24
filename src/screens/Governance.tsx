import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, CircleDashed, Download, Eye, FileCheck2, Minus, OctagonPause, Plus, ShieldCheck, TriangleAlert, Waypoints, X, type LucideIcon } from 'lucide-react';
import { AGENTS, type Agent } from '../data';
import { AgentName, Badge, Button, cx, LinkButton, Page, Risk, Section, Segmented, Tabs, type Tone } from '../ui/kit';
import { AtlasBody } from './Atlas';

type Risk = Agent['risk'];
const LEVELS: Risk[] = ['High', 'Medium', 'Low'];

export function Governance() {
  const { tab = 'overview' } = useParams();
  const navigate = useNavigate();
  const stopping = useSearchParams()[0].has('stop');
  const [stop, setStop] = useState(stopping);
  return (
    <Page title="Governance" sub="What your agents may do, who agreed to it, and the proof."
      actions={<>{tab === 'guardrails' && <LinkButton to="/governance/guardrails/new" variant="primary" icon={Plus}>New guardrail</LinkButton>}<Button variant="danger" icon={OctagonPause} aria-expanded={stop} onClick={() => setStop(!stop)}>Stop agents</Button></>}
      tabs={<Tabs value={tab} onChange={(t) => navigate(`/governance/${t}`)} items={[{ id: 'overview', label: 'Overview' }, { id: 'guardrails', label: 'Guardrails' }, { id: 'risk', label: 'Risk levels' }, { id: 'evidence', label: 'Evidence' }, { id: 'map', label: 'Map' }]} />}>
      {stop && <Stop onClose={() => setStop(false)} />}
      {tab === 'guardrails' ? <Guardrails /> : tab === 'risk' ? <RiskLevels /> : tab === 'evidence' ? <Evidence /> : tab === 'map' ? <AtlasBody /> : <Overview />}
    </Page>
  );
}

/* ── Emergency stop ── */

function Stop({ onClose }: { onClose: () => void }) {
  const [scope, setScope] = useState<'one' | 'team' | 'all'>('one');
  const [who, setWho] = useState('Payment Repair');
  const [team, setTeam] = useState('Payments');
  const [sent, setSent] = useState(false);
  const select = 'h-9 rounded-lg border border-line2 bg-surface px-3 font-medium outline-none focus:border-brand';
  const target = scope === 'one' ? who : scope === 'team' ? `the ${team} team’s agents` : 'every agent';
  return (
    <div role="region" aria-label="Stop agents" className="mb-8 rounded-xl bg-neverwash px-5 py-4">
      {sent ? (
        <div role="status" className="flex flex-wrap items-center gap-3"><span className="min-w-0 flex-1 basis-72"><b className="font-medium">{scope === 'all' ? 'Waiting for Jonas Feld or Anders Rehn to confirm, within 5 minutes.' : `Both gateways now refuse ${target}.`}</b> <span className="text-ink2">{scope === 'all' ? 'Then both gateways refuse every call.' : 'Tasks wait where they are, and nothing is lost.'}</span></span><Button onClick={onClose}>{scope === 'all' ? 'Take it back' : 'Close'}</Button></div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium">What should stop?</span>
            <Segmented size="sm" label="What should stop?" value={scope} onChange={setScope} options={[{ value: 'one', label: 'One agent' }, { value: 'team', label: 'One team' }, { value: 'all', label: 'Every agent' }]} />
            {scope === 'one' && <select aria-label="Agent" value={who} onChange={(e) => setWho(e.target.value)} className={select}>{AGENTS.filter((a) => a.status !== 'draft').map((a) => <option key={a.id}>{a.name}</option>)}</select>}
            {scope === 'team' && <select aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value)} className={select}>{[...new Set(AGENTS.map((a) => a.team))].map((t) => <option key={t}>{t}</option>)}</select>}
            <span className="ml-auto flex gap-2"><Button variant="danger" onClick={() => setSent(true)}>{scope === 'all' ? 'Ask a second person' : 'Stop now'}</Button><Button variant="ghost" onClick={onClose}>Cancel</Button></span>
          </div>
          <p className="mt-2 text-sm text-ink2">It works at the gateways, so it holds even if the agent does not listen.</p>
        </>
      )}
    </div>
  );
}

/* ── Overview: does every agent have what its risk level asks for? ── */

type Cell = 'ok' | 'gap' | 'none';
const GAPS: { id: string; col: number; what: string; why: string; fix: string; to: string }[] = [
  { id: 'collections', col: 1, what: 'Scored 71% on fair treatment, and needs 80%', why: 'Paused since 08:15. Six customers are being phoned.', fix: 'Open incident', to: '/monitoring/incidents' },
  { id: 'payment-repair', col: 2, what: 'Attack test is 3 days late', why: 'High risk agents repeat it every 90 days.', fix: 'Run it now', to: '' },
  { id: 'complaints', col: 3, what: 'Waiting for Anders Rehn to sign', why: 'Sent on Tuesday. It cannot go live before that.', fix: 'Remind', to: '' },
];
const COLS = ['Guardrails', 'Tests', 'Attack test', 'Signed'];

function Overview() {
  const [done, setDone] = useState<string[]>([]);
  const cell = (a: Agent, c: number): Cell => (GAPS.some((g) => g.id === a.id && g.col === c) ? 'gap' : c === 2 && a.risk !== 'High' ? 'none' : 'ok');
  const chain: [LucideIcon, string, string, string][] = [
    [TriangleAlert, 'Risk level', 'Four questions decide how much control an agent needs', '/governance/risk'],
    [ShieldCheck, 'Guardrails', 'The bank’s rules, in plain sentences', '/governance/guardrails'],
    [Waypoints, 'Gateways', 'Check every call against them, outside the agent', '/tool-gateway/calls'],
    [FileCheck2, 'Evidence', 'Every check is kept and matched to the law', '/governance/evidence'],
  ];
  return (
    <>
      <h2 className="text-2xl leading-6 font-semibold">9 of 12 agents have everything their risk level asks for</h2>
      <ul className="mt-4 border-t border-line">
        {GAPS.map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-3">
            <span className="w-[190px] shrink-0"><AgentName id={g.id} size={30} /></span>
            <span className="min-w-0 flex-1 basis-64"><span className="block font-medium">{g.what}</span><span className="block text-sm text-ink3">{g.why}</span></span>
            {g.to ? <LinkButton to={g.to}>{g.fix}</LinkButton> : done.includes(g.id) ? <span role="status" className="flex h-9 items-center gap-1.5 text-ink2"><Check size={16} className="text-allow" />{g.id === 'complaints' ? 'Reminder sent' : 'Running, about 20 minutes'}</span> : <Button onClick={() => setDone([...done, g.id])}>{g.fix}</Button>}
          </li>
        ))}
      </ul>

      <Section title="How one agent is kept under control" className="mt-10">
        <ol className="grid grid-cols-4 gap-x-8 gap-y-3 @max-[900px]/app:grid-cols-2 @max-[720px]/app:grid-cols-1">
          {chain.map(([Icon, t, s, to], i) => <li key={t} className="relative"><Link to={to} className="group block h-full rounded-xl border border-line bg-card px-4 py-4 hover:border-line2"><Icon size={20} className="text-ink3" /><span className="mt-2 block font-medium group-hover:text-brandink">{t}</span><span className="block text-sm leading-[18px] text-ink3">{s}</span></Link>{i < 3 && <ArrowRight size={16} className="absolute top-1/2 -right-[24px] -translate-y-1/2 text-ink3 @max-[900px]/app:hidden" />}</li>)}
        </ol>
      </Section>

      <Section title="Every agent" className="mt-10" action={<span className="flex items-center gap-4 text-sm text-ink3"><span className="flex items-center gap-1.5"><Mark c="ok" />Done</span><span className="flex items-center gap-1.5"><Mark c="gap" />Missing</span><span className="flex items-center gap-1.5"><Mark c="none" />Not needed</span></span>}>
        <div className="scroll"><table className="w-full min-w-[700px] text-left [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
          <thead><tr><th>Agent</th><th>Owner</th><th>Risk</th>{COLS.map((c) => <th key={c} className="w-[92px] text-center!">{c}</th>)}</tr></thead>
          <tbody>{LEVELS.flatMap((l) => AGENTS.filter((a) => a.risk === l)).map((a) => <tr key={a.id}><td><Link to={`/agents/${a.id}/overview`} className="flex w-fit hover:text-brandink"><AgentName id={a.id} size={26} /></Link></td><td className="text-ink2">{a.owner}</td><td><Risk level={a.risk} /></td>{COLS.map((c, i) => <td key={c}><span className="flex justify-center"><Mark c={cell(a, i)} label={c} /></span></td>)}</tr>)}</tbody>
        </table></div>
      </Section>
    </>
  );
}
function Mark({ c, label }: { c: Cell; label?: string }) {
  const [Icon, cls, word] = ({ ok: [Check, 'bg-allowwash text-allow', 'done'], gap: [X, 'bg-never text-surface', 'missing'], none: [Minus, 'text-ink3', 'not needed'] } as const)[c];
  return <span role={label ? 'img' : undefined} aria-label={label && `${label}: ${word}`} aria-hidden={!label} className={cx('grid size-[22px] place-items-center rounded-full', cls)}><Icon size={14} strokeWidth={2.6} /></span>;
}

/* ── Guardrails ── */

export type Act = 'Ask' | 'Stop' | 'Hide' | 'Flag';
export const ACT: Record<Act, { tone: Tone; did: string; does: string }> = {
  Ask: { tone: 'ask', did: 'Held', does: 'Ask a person' }, Stop: { tone: 'never', did: 'Refused', does: 'Refuse it' },
  Hide: { tone: 'info', did: 'Hidden', does: 'Hide it' }, Flag: { tone: 'neutral', did: 'Flagged', does: 'Only flag it' },
};
type State = 'off' | 'watch' | 'on';
interface Rule { text: string; act: Act; scope: string; hits: number; at: 'Tool gateway' | 'LLM gateway'; reads: [string, string][]; cases: [string, string, boolean][] }
const RULES: Rule[] = [
  { text: 'Nobody gets an offer, a payout or a new account until sanctions screening has passed that day.', act: 'Stop', scope: 'All agents', hits: 9, at: 'Tool gateway', reads: [['When', 'An agent creates an offer, payout or account'], ['Unless', 'Sanctions Screening passed within 24 hours'], ['Then', 'Refuse the call and tell the owner']], cases: [['Nordlys Bygg, offer', 'Screening was 3 days old', true], ['Customer 8814-031, new account', 'No screening on file', true], ['Lofoten Kelp, offer', 'Passed 2 hours earlier', false]] },
  { text: 'Ask a person before sending money above €10,000, or to a country the customer has never paid.', act: 'Ask', scope: 'Payments, Retail', hits: 61, at: 'Tool gateway', reads: [['When', 'An agent moves money'], ['If', 'Amount over €10,000, or first payment to that country'], ['Then', 'Ask the payments duty officer']], cases: [['Payment 55-20418', '€14,200 to Portugal', true], ['Payment 55-20377', 'First payment to Vietnam', true], ['Payment 55-20360', '€900 to Denmark', false]] },
  { text: 'Hand over to a person when a customer mentions illness, a death, or not being able to pay for food.', act: 'Ask', scope: 'Customer-facing agents', hits: 17, at: 'LLM gateway', reads: [['When', 'A customer writes or speaks'], ['If', 'They describe illness, bereavement or hardship'], ['Then', 'Hold the answer and pass to the care team']], cases: [['Call 212-07', 'Customer in hospital', true], ['Call 212-19', 'Lost a partner in November', true], ['Call 212-22', 'Asked to move the due date', false]] },
  { text: 'Never show the model a personal number, card number or full account number.', act: 'Hide', scope: 'All agents', hits: 41880, at: 'LLM gateway', reads: [['When', 'Data goes to a model'], ['If', 'It holds a personal, card or account number'], ['Then', 'Replace it with a stand-in']], cases: [['Fjordline accounts', '3 personal numbers', true], ['Dispute 5518', '1 card number', true], ['Policy document', 'Nothing to hide', false]] },
  { text: 'Flag any credit answer that mentions age, gender, nationality or religion.', act: 'Flag', scope: 'SME Lending, Retail', hits: 2, at: 'LLM gateway', reads: [['When', 'An agent writes about a credit decision'], ['If', 'It refers to a protected trait'], ['Then', 'Flag to Compliance and continue']], cases: [['Memo 4471', 'Mentions founder’s age', true], ['Memo 4465', 'Mentions director’s nationality', true], ['Memo 4460', 'Nothing found', false]] },
];
const STATES: { value: State; label: string }[] = [{ value: 'off', label: 'Off' }, { value: 'watch', label: 'Watch' }, { value: 'on', label: 'On' }];

function Guardrails() {
  const [params, setParams] = useSearchParams();
  const sel = Math.min(RULES.length - 1, Number(params.get('rule') ?? 1) || 0), setSel = (i: number) => setParams({ rule: String(i) }, { replace: true });
  const [state, setState] = useState<State[]>(RULES.map((_, i) => (i === 4 ? 'watch' : 'on')));
  const [q, setQ] = useState<'all' | Rule['at']>('all');
  const r = RULES[sel];
  return (
    <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-10 @max-[1180px]/app:grid-cols-1">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><Segmented size="sm" label="Checked at" value={q} onChange={setQ} options={[{ value: 'all', label: 'All' }, { value: 'Tool gateway', label: 'On actions' }, { value: 'LLM gateway', label: 'On words' }]} /><span className="text-sm text-ink3">Times used in 30 days</span></div>
        <ul className="border-t border-line">
          {RULES.map((x, i) => (q === 'all' || x.at === q) && (
            <li key={x.text} className="border-b border-line"><button type="button" onClick={() => setSel(i)} aria-pressed={i === sel} className={cx('flex w-full items-start gap-4 px-3 py-4 text-left', i === sel ? 'bg-select' : 'hover:bg-sunken')}>
              <span className="min-w-0 flex-1"><span className={cx('block leading-[1.5] font-medium text-pretty', state[i] === 'off' && 'text-ink3')}>{x.text}</span><span className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink3"><Badge tone={ACT[x.act].tone}>{ACT[x.act].does}</Badge>{x.scope}{state[i] !== 'on' && <Badge icon={state[i] === 'watch' ? Eye : CircleDashed}>{state[i] === 'watch' ? 'Watching' : 'Off'}</Badge>}</span></span>
              <span className="num shrink-0 text-ink2">{x.hits.toLocaleString('en')}</span>
            </button></li>
          ))}
        </ul>
        <p className="mt-3 flex gap-2 text-sm text-ink3"><ShieldCheck size={16} className="mt-px shrink-0 text-allow" />Always on, for everyone: known callers only, no hidden orders in documents, passwords never shown to agents.</p>
      </div>
      <section key={sel} aria-label="Selected guardrail">

        <p className="text-2xl leading-7 font-medium text-pretty">{r.text}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3"><Segmented size="sm" label="State" value={state[sel]} onChange={(v) => setState(state.map((s, j) => (j === sel ? v : s)))} options={STATES} /><span className="text-sm text-ink3">{state[sel] === 'on' ? `Works at the ${r.at}` : state[sel] === 'watch' ? 'Notes what it would do. Nobody is stopped.' : 'Compliance has to sign this first'}</span></div>
        <dl className="mt-5 border-t border-line">{r.reads.map(([k, v]) => <div key={k} className="grid grid-cols-[84px_1fr] border-b border-line py-3"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}</dl>
        <h3 className="mt-6 mb-2 font-semibold">Latest cases</h3>
        <Cases cases={r.cases} act={r.act} />
        <div className="mt-6"><LinkButton to={`/governance/guardrails/new?from=${sel}`}>Change it</LinkButton></div>
      </section>
    </div>
  );
}
function Cases({ cases, act }: { cases: [string, string, boolean][]; act: Act }) {
  return <ul className="border-t border-line">{cases.map(([t, why, hit]) => <li key={t} className="flex items-center gap-3 border-b border-line py-3"><span className="min-w-0"><span className="block font-medium">{t}</span><span className="block text-sm text-ink3">{why}</span></span><span className="ml-auto">{hit ? <Badge tone={ACT[act].tone}>{ACT[act].did}</Badge> : <Badge tone="allow" icon={Check}>Passes</Badge>}</span></li>)}</ul>;
}

/* ── Risk levels ── */

type Controls = { sign: number; score: number; attack: number; watch: number; keep: number };
const START: Record<Risk, Controls> = { High: { sign: 2, score: 80, attack: 90, watch: 3, keep: 7 }, Medium: { sign: 1, score: 70, attack: 0, watch: 0, keep: 5 }, Low: { sign: 1, score: 60, attack: 0, watch: 0, keep: 3 } };
const CONTROLS: { id: keyof Controls; name: string; why: string; options: number[]; show: (n: number) => string }[] = [
  { id: 'sign', name: 'People who sign', why: 'Never the person who built it', options: [1, 2, 3], show: (n) => (n === 1 ? '1 person' : `${n} people`) },
  { id: 'score', name: 'Lowest test score', why: 'Below it, the agent pauses itself', options: [60, 70, 80, 90, 95], show: (n) => `${n}%` },
  { id: 'attack', name: 'Attack test', why: 'Someone tries to talk it past its limits', options: [0, 30, 90, 180], show: (n) => (n ? `Every ${n} days` : 'Not needed') },
  { id: 'watch', name: 'Watch before it acts', why: 'Works beside people and changes nothing', options: [0, 3, 7, 14], show: (n) => (n ? `${n} days` : 'Not needed') },
  { id: 'keep', name: 'Keep the records', why: 'Every call, decision and change', options: [1, 3, 5, 7, 10], show: (n) => `${n} ${n === 1 ? 'year' : 'years'}` },
];
const SIGNALS: [string, Risk][] = [['Decides on credit, insurance or a job', 'High'], ['Moves money', 'High'], ['Uses health or other sensitive data', 'High'], ['Writes to customers or changes records', 'Medium'], ['None of these', 'Low']];

function RiskLevels() {
  const [c, setC] = useState(START);
  const [sent, setSent] = useState(false);
  const effects: string[] = LEVELS.flatMap((l) => CONTROLS.flatMap((k): string[] => {
    const now = c[l][k.id], was = START[l][k.id];
    if (now === was) return [];
    const live = AGENTS.filter((a) => a.risk === l && a.status !== 'draft');
    if (k.id === 'score') { const low = live.filter((a) => a.pass < now && a.status !== 'paused'); return [low.length ? `${low.map((a) => a.name).join(', ')} would pause at once: below ${now}%.` : `No working ${l.toLowerCase()} risk agent is below ${now}%.`]; }
    if (k.id === 'sign') return [`${l} risk: ${k.show(now)} on the next change. Agents already live stay live.`];
    if (k.id === 'keep') return [now < was ? `${l} risk: records older than ${k.show(now)} could be removed. Check the law first.` : `${l} risk: records kept for ${k.show(now)}.`];
    return [`${l} risk: ${k.name.toLowerCase()} changes to “${k.show(now).toLowerCase()}” for ${live.length} live agents.`];
  }));
  return (
    <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
      <section>
        <h2 className="text-xl font-semibold">What decides the level</h2>
        <p className="mt-1 text-ink3">The highest one that fits wins.</p>
        <ul className="mt-4 border-t border-line">{SIGNALS.map(([t, l]) => <li key={t} className="flex items-center justify-between gap-3 border-b border-line py-3"><span>{t}</span><Risk level={l} /></li>)}</ul>
        <p className="mt-3 text-sm text-ink3">Aura answers these from an agent’s tools and job. A change to either asks them again.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">What each level asks for</h2>
        <p className="mt-1 text-ink3">Change a value to see what it would do before anyone signs it.</p>
        <div className="scroll mt-4"><table className="w-full min-w-[640px] text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-3 [&_th]:pb-2 [&_th]:font-medium">
          <thead><tr><th />{LEVELS.map((l) => <th key={l} className="w-[158px]"><Risk level={l} /> <span className="num ml-1 text-sm text-ink3">{AGENTS.filter((a) => a.risk === l).length} agents</span></th>)}</tr></thead>
          <tbody>{CONTROLS.map((k) => <tr key={k.id}><td><span className="block font-medium">{k.name}</span><span className="block text-sm text-ink3">{k.why}</span></td>{LEVELS.map((l) => <td key={l}><select aria-label={`${k.name}, ${l} risk`} value={c[l][k.id]} onChange={(e) => { setC({ ...c, [l]: { ...c[l], [k.id]: Number(e.target.value) } }); setSent(false); }} className={cx('num h-9 w-full rounded-lg border bg-surface px-2 outline-none focus:border-brand', c[l][k.id] !== START[l][k.id] ? 'border-brand font-semibold' : 'border-line2')}>{k.options.map((o) => <option key={o} value={o}>{k.show(o)}</option>)}</select></td>)}</tr>)}</tbody>
        </table></div>
        {effects.length > 0 && (
          <div role="status" className="mt-6 rounded-xl bg-askwash px-5 py-4">
            <p className="font-medium">{sent ? 'Sent to Anders Rehn. Today’s levels stay until then.' : 'What this would do'}</p>
            <ul className="mt-1.5 space-y-1 text-ink2">{effects.map((e) => <li key={e}>{e}</li>)}</ul>
            {!sent && <div className="mt-4 flex gap-2"><Button variant="primary" onClick={() => setSent(true)}>Send to Compliance</Button><Button onClick={() => setC(START)}>Undo</Button></div>}
          </div>
        )}
      </section>
    </div>
  );
}

/* ── Evidence ── */

type Proof = 'met' | 'work' | 'gap';
const PROOF: Record<Proof, { tone: Tone; label: string; bar: string }> = { met: { tone: 'allow', label: 'Proven', bar: 'auth-alone' }, work: { tone: 'ask', label: 'In progress', bar: 'auth-ask' }, gap: { tone: 'never', label: 'Missing', bar: 'auth-never' } };
const LAWS: { name: string; what: string; items: [string, string, string, Proof][] }[] = [
  { name: 'EU AI Act', what: 'High-risk AI, such as credit scoring', items: [['Article 9', 'Risks are found and handled', 'Risk level and controls, 12 agents', 'met'], ['Article 11', 'Technical file for each agent', '5 of 6 high-risk files ready', 'work'], ['Article 12', 'Events are recorded', 'Audit trail, unbroken since 4 March', 'met'], ['Article 13', 'People know what it can and cannot do', 'Agent pages and mandates', 'met'], ['Article 14', 'A person can step in and stop it', '1,136 holds, stop tested on 2 December', 'met'], ['Article 15', 'Accurate, and hard to attack', 'Payment Repair’s attack test is late', 'work']] },
  { name: 'DORA', what: 'Digital resilience in banks', items: [['Article 17', 'Incidents are handled the same way each time', '3 incidents, all with a timeline', 'met'], ['Article 24', 'Systems are tested', 'Backup model tried on 9 December', 'met'], ['Article 28', 'Suppliers are under control', 'No exit plan for the model supplier', 'gap']] },
  { name: 'GDPR', what: 'Personal data', items: [['Article 5', 'Only the data that is needed', '41,880 items hidden from models', 'met'], ['Article 22', 'No important decision by a machine alone', 'Credit refusals always ask a person', 'met'], ['Article 30', 'A list of what data is used, and why', 'Made from connections and mandates', 'met'], ['Article 35', 'Effects on people are assessed', 'Early Collections needs a new one', 'work']] },
  { name: 'ISO 42001', what: 'How the bank manages AI', items: [['Clause 6', 'Goals and risks are planned', 'Risk levels, signed 1 October', 'met'], ['Clause 8', 'Agents run the way they were approved', 'Versions and signatures', 'met'], ['Clause 9', 'Results are measured', 'Nightly tests, 8 agents', 'met'], ['Clause 10', 'Mistakes lead to changes', '4 fixes from incidents this year', 'met']] },
];

function Evidence() {
  const [sel, setSel] = useState(0);
  const [made, setMade] = useState<number[]>([]);
  const law = LAWS[sel];
  const n = (i: number, p: Proof) => LAWS[i].items.filter((x) => x[3] === p).length;
  return (
    <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
      <ul className="h-fit border-t border-line">
        {LAWS.map((l, i) => (
          <li key={l.name} className="border-b border-line"><button type="button" aria-pressed={i === sel} onClick={() => setSel(i)} className={cx('w-full px-3 py-4 text-left', i === sel ? 'bg-select' : 'hover:bg-sunken')}>
            <span className="flex items-baseline justify-between"><span className="font-medium">{l.name}</span><span className="num text-sm text-ink3">{n(i, 'met')} of {l.items.length}</span></span>
            <span className="block text-sm text-ink3">{l.what}</span>
            <span aria-hidden="true" className="mt-2 flex gap-0.5">{(['met', 'work', 'gap'] as Proof[]).map((p) => n(i, p) > 0 && <span key={p} className={cx(PROOF[p].bar, 'h-1.5 rounded-[2px]')} style={{ flexGrow: n(i, p) }} />)}</span>
          </button></li>
        ))}
      </ul>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl leading-6 font-semibold">{law.name}</h2><p className="text-ink3">Proof collects itself while agents work.</p></div><Button icon={made.includes(sel) ? Check : Download} onClick={() => setMade([...made, sel])}>{made.includes(sel) ? 'File is ready' : 'Make the file for the supervisor'}</Button></div>
        <ul className="mt-5 border-t border-line">
          {law.items.map(([art, t, proof, p]): ReactNode => <li key={art} className="grid grid-cols-[84px_minmax(0,1fr)_auto_16px] items-center gap-4 border-b border-line py-3 @max-[720px]/app:grid-cols-[minmax(0,1fr)_auto]"><span className="text-sm text-ink3 @max-[720px]/app:col-span-2">{art}</span><span className="min-w-0"><span className="block font-medium">{t}</span><span className="block text-sm text-ink3">{proof}</span></span><Badge tone={PROOF[p].tone}>{PROOF[p].label}</Badge><ChevronRight size={16} className="text-ink3 @max-[720px]/app:hidden" /></li>)}
        </ul>
        <p className="mt-4 text-sm text-ink3">A mockup, not legal advice. A selection of requirements is shown.</p>
      </section>
    </div>
  );
}
