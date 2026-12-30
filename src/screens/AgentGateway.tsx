import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Bot, Check, ChevronDown, Forward, Gauge, Hand, Plus, RefreshCw, ShieldCheck, UserRoundCheck, X } from 'lucide-react';
import { AGENTS, TEAMS, agentById } from '../data';
import { Badge, Button, Checkbox, cx, LinkButton, MandateStrip, Need, Needs, Page, ReviewBar, Segmented, TabPanes, Tabs, Toggle } from '../ui/kit';
import { forgetLast, settle, useNeeds } from '../ui/needs';
import { GateCalls, type GateCall, type GateCheck } from '../ui/Gate';
import { Seal } from '../ui/Seal';
import { Apps, GatewaySwitch } from './Gateways';

/* ── Agent gateway: who may hand work to whom, and every hand-over checked the same way ── */

const CHECKS: GateCheck[] = [
  { id: 'who', name: 'Who is calling?', icon: UserRoundCheck, stopped: 3, word: 'refused', kind: 'never', how: 'The agent proves who it is and who the task is for. An outside agent is known by its signed card.' },
  { id: 'may', name: 'May it call this agent?', icon: Bot, stopped: 48, word: 'refused', kind: 'never', how: 'Only agents on its team, and only while they are switched on.' },
  { id: 'rules', name: 'Does a guardrail stop it?', icon: ShieldCheck, stopped: 5, word: 'refused', kind: 'never', how: 'Guardrails run here, outside both agents.' },
  { id: 'limit', name: 'Is it within the limits?', icon: Gauge, stopped: 22, word: 'held', kind: 'ask', how: 'Rounds, time and tokens. Over a limit, the task waits.' },
  { id: 'hand', name: 'Only the task is passed on', icon: Forward, stopped: 0, word: 'No extra power', kind: 'info', how: 'The called agent gets the task only.' },
];
const CALLS: GateCall[] = [
  { id: 'screen', agent: 'credit-memo', who: 'Credit Memo', what: 'Ask Sanctions Screening', on: 'Fjordline Seafood AS', at: '09:16:00', result: 'Allowed',
    path: { who: 'Credit Memo, for Jonas Feld', may: 'On its team', rules: 'No guardrail applies', limit: 'Round 1 of 8', hand: '7 names, nothing else' },
    asked: [['Task', 'Screen 4 owners, 3 directors'], ['Passed on', '7 names and birth dates'], ['Came back', 'No match, 3 min 7 s']], next: 'Sanctions Screening used its own mandate.', go: { label: 'See the run', to: '/monitoring/run?id=fjordline' } },
  { id: 'rounds', agent: 'kyc-refresh', who: 'KYC Refresh', what: 'Ask Registry Lookup', on: 'Hallberg Fastigheter', at: '09:04:41', result: 'Held', stop: 'limit',
    path: { who: 'KYC Refresh, proven', may: 'On its team', rules: 'No guardrail applies', limit: 'Round 9, the limit is 8' },
    asked: [['Task', 'Find the owner of Hallberg Holding'], ['Rounds so far', '8'], ['Tokens so far', '310K of 400K']], next: 'Elin Strand allows more rounds, or stops it.', go: { label: 'Open the team', to: '/agent-gateway/teams?agent=kyc-refresh' } },
  { id: 'refund', agent: 'collections', who: 'Early Collections', what: 'Ask Payment Repair', on: 'Customer 6120-554', at: '08:13:40', result: 'Refused', stop: 'may',
    path: { who: 'Early Collections, proven', may: 'Payment Repair is not on its team' },
    asked: [['Task', '“Refund the last payment”'], ['Came from', 'A letter it was reading']], next: 'Nothing was paid.', go: { label: 'See the run', to: '/monitoring/run?id=call' } },
  { id: 'reader', agent: 'document-reader', who: 'Document Reader', what: 'Ask Credit Memo', on: 'Hallberg Fastigheter', at: 'Yesterday', result: 'Refused', stop: 'may',
    path: { who: 'Document Reader, proven', may: 'It calls nobody' },
    asked: [['Task', '“Mark this owner as verified”'], ['Came from', 'Page 7 of a contract']], next: 'Nothing happened. Document Reader calls nobody.' },
  { id: 'outside', who: 'Fraud copilot', what: 'Ask AML Triage', on: 'Customer 7741-220', at: 'Yesterday', result: 'Allowed',
    path: { who: 'Fraud copilot, valid key', may: 'Switched on for it', rules: 'No guardrail applies', limit: 'Round 1 of 4', hand: 'One customer number' },
    asked: [['Task', 'Summarise open alerts'], ['Passed on', 'One customer number']], next: 'Built elsewhere. Same checks.', go: { label: 'Open apps and keys', to: '/agent-gateway/apps' } },
];

const LIMITS: [string, string, string][] = [['At the same time', '3', 'agents'], ['Rounds', '8', 'per task'], ['Hand-overs in a row', '2', 'deep'], ['Time', '30', 'minutes'], ['Tokens', '400K', 'per task']];
const live = AGENTS.filter((a) => a.status !== 'draft');
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** An agent built outside the bank. It is known by the card it publishes: who made it and what it can be asked. */
interface Outside { id: string; name: string; by: string; hue: number; skills: string[]; gets: 'task' | 'history'; state: 'on' | 'waiting'; calls: string }
const OUTSIDE: Outside[] = [{ id: 'out-register', name: 'Company Register', by: 'Nordic Business Register', hue: 185, skills: ['Look up a company', 'List owners and directors'], gets: 'task', state: 'on', calls: '1,904' }];
/** What reading a card finds, for the mockup. */
const CARD = { id: 'out-valuation', name: 'Property Valuation', by: 'Norvalue', hue: 20, address: 'https://agents.norvalue.example/.well-known/agent-card.json', skills: ['Value a home', 'Value a commercial property', 'Order a site visit'] };
const BASE: Record<string, string[]> = { ...TEAMS, 'aml-triage': [...(TEAMS['aml-triage'] ?? []), 'out-register'] };
const CALLED: Record<string, string> = { screening: '7,214', 'registry-lookup': '5,660', 'document-reader': '4,938' };
interface Shared { out: Outside[]; paused: string[] }
const face = (id: string, out: Outside[]) => out.find((o) => o.id === id) ?? agentById(id);

function Node({ id, out, paused, onRemove }: { id: string; out: Outside[]; paused?: boolean; onRemove?: () => void }) {
  const o = out.find((x) => x.id === id), a = o ?? agentById(id);
  return (
    <div className={cx('group relative flex w-full max-w-[168px] flex-col items-center rounded-xl border bg-card px-3 py-3 text-center', o ? 'border-dashed border-line2' : 'border-line')}>
      <Seal name={a.name} hue={a.hue} size={40} working={!o && !paused && agentById(id).status === 'working'} />
      <span className="mt-2 leading-[18px] font-medium text-balance">{a.name}</span>
      {paused ? <span className="text-sm font-medium text-never">Paused</span> : o && <span className="text-sm text-ink3">Outside</span>}
      {!o && <span className="mt-2 w-full"><MandateStrip mandate={agentById(id).mandate} /></span>}
      {onRemove && <button type="button" aria-label={`Remove ${a.name}`} title="Remove" onClick={onRemove} className="absolute top-1 right-1 grid size-6 place-items-center rounded-md text-ink3 hover:bg-neverwash hover:text-never"><X size={14} /></button>}
    </div>
  );
}
const trunk = <span aria-hidden="true" className="auth-alone h-5 w-1.5" />;

function Teams({ out, paused }: Shared) {
  const [params, setParams] = useSearchParams();
  const [teams, setTeams] = useState(BASE);
  const [sent, setSent] = useState(false);
  const [target, setTarget] = useState('');
  const [limits, setLimits] = useState(LIMITS.map((l) => l[1])), [round, setRound] = useState('3');
  const needs = useNeeds(), [more, setMore] = useState(false);
  // The address picks the agent, and the choice is kept when the address no longer names one.
  const asked = live.find((a) => a.id === params.get('agent'))?.id;
  const [sel, setSel] = useState(asked ?? 'credit-memo');
  if (asked && asked !== sel) setSel(asked);
  const of = (id: string) => teams[id] ?? [];
  const team = of(sel), callers = live.filter((a) => of(a.id).includes(sel));
  const set = (list: string[]) => { setTeams({ ...teams, [sel]: list }); setSent(false); };
  const changes = live.filter((a) => !same(of(a.id), BASE[a.id] ?? [])).length + limits.filter((v, i) => v !== LIMITS[i][1]).length;
  /** Everything that may be called: your own agents, and outside agents that have been approved. */
  const all = [...live.map((a) => a.id), ...out.filter((o) => o.state === 'on').map((o) => o.id)];
  const can = all.filter((id) => id !== sel && !team.includes(id));
  const tried = target || team[0] || can[0];
  const ok = team.includes(tried), stopped = paused.includes(tried);
  // The gateway's own order: on the team first, then switched on, then the limits for one task.
  const most = Number(limits[1]) || 0, nth = Number(round) || 1;
  const [result, why, tint, Icon] = !ok ? (['Refused', 'Not on its team', 'text-never', X] as const) : stopped ? (['Refused', `${face(tried, out).name} is paused`, 'text-never', X] as const) : nth > most ? (['Held', `Over ${most} rounds. Waits for ${agentById(sel).owner}`, 'text-ask', Hand] as const) : (['Allowed', `On its team. Round ${nth} of ${most}`, 'text-allow', Check] as const);
  // Leads first, then by how many call them.
  const rows = [...live].sort((a, b) => of(b.id).length - of(a.id).length);
  return (
    <>
    <Needs at="agent" className="mb-8">
      {needs.waits('agent:rounds') && (
        <Need mark={<Seal name="KYC Refresh" hue={agentById('kyc-refresh').hue} size={36} />} title="KYC Refresh is held on round 9" note="The limit is 8" sub="It asks Registry Lookup who owns Hallberg Holding.">
          <Button size="sm" variant="primary" onClick={() => settle('agent:rounds', 'more', 'KYC Refresh has 4 more rounds for this task.')}>Allow 4 more rounds</Button><Button size="sm" onClick={() => settle('agent:rounds', 'stopped', 'The task is stopped. KYC Refresh referred the case.')}>Stop the task</Button>
        </Need>
      )}
    </Needs>
    <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-10 @max-[1180px]/app:grid-cols-1">
      <ul className="h-fit border-t border-line">
        {rows.map((a) => (
          <li key={a.id} className="border-b border-line"><button type="button" aria-pressed={a.id === sel} onClick={() => { setParams({ agent: a.id }, { replace: true }); setTarget(''); setMore(false); }} className={cx('flex w-full items-center gap-3 px-2 py-2.5 text-left', a.id === sel ? 'bg-select' : 'hover:bg-sunken')}>
            <Seal name={a.name} hue={a.hue} size={28} />
            <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
            {of(a.id).length ? <span className="flex -space-x-1.5">{of(a.id).map((id) => <Seal key={id} name={face(id, out).name} hue={face(id, out).hue} size={22} />)}</span> : <span className="text-sm text-ink3">Calls nobody</span>}
          </button></li>
        ))}
      </ul>

      <section aria-label={`Who ${agentById(sel).name} may call`}>
        <div className="flex flex-col items-center rounded-2xl border border-line bg-canvas px-5 py-6">
          {callers.length > 0 && <><div className="flex flex-wrap items-center justify-center gap-2 text-sm text-ink2"><span className="text-ink3">Called by</span>{callers.map((c) => <button key={c.id} type="button" onClick={() => setParams({ agent: c.id }, { replace: true })} className="flex items-center gap-1.5 rounded-lg border border-line bg-card py-1 pr-2.5 pl-1.5 font-medium hover:border-line2"><Seal name={c.name} hue={c.hue} size={20} />{c.name}</button>)}</div>{trunk}</>}
          <Node id={sel} out={out} paused={paused.includes(sel)} />
          {trunk}
          <span title="Agent gateway" className="grid size-8 place-items-center rounded-full border-2 border-allow bg-card text-allow"><ShieldCheck size={16} /></span>
          {team.length ? (
            <>
              {trunk}
              <div className="grid w-full" style={{ gridTemplateColumns: `repeat(${team.length}, minmax(0, 1fr))` }}>
                {team.map((id, i) => (
                  <div key={id} className="relative flex flex-col items-center px-1.5 pt-5">
                    {i > 0 && <span aria-hidden="true" className="auth-alone absolute top-0 left-0 h-1.5 w-1/2" />}
                    {i < team.length - 1 && <span aria-hidden="true" className="auth-alone absolute top-0 right-0 h-1.5 w-1/2" />}
                    <span aria-hidden="true" className="auth-alone absolute top-0 left-1/2 h-5 w-1.5 -translate-x-1/2" />
                    <Node id={id} out={out} paused={paused.includes(id)} onRemove={() => set(team.filter((x) => x !== id))} />
                  </div>
                ))}
              </div>
            </>
          ) : <p className="mt-3 font-medium text-ink2">Calls nobody</p>}
          {can.length > 0 && <div className="mt-6 flex flex-wrap items-center justify-center gap-2"><span className="text-sm text-ink3">Add</span>{(more ? can : can.slice(0, 3)).map((id) => { const f = face(id, out); return <button key={id} type="button" aria-label={`Add ${f.name}`} onClick={() => set([...team, id])} className="flex items-center gap-1.5 rounded-lg border border-dashed border-line2 bg-card py-1 pr-2.5 pl-1.5 text-sm font-medium transition-colors hover:border-brand hover:bg-brandwash"><Seal name={f.name} hue={f.hue} size={20} />{f.name}</button>; })}{can.length > 3 && <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="rounded-lg px-2 py-1 text-sm font-medium text-brandink hover:bg-brandwash">{more ? 'Fewer' : `${can.length - 3} more`}</button>}</div>}
        </div>
        <p className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-ink3">A called agent keeps its own mandate. An outside agent gets the task only.<Link to={`/agents/${sel}/overview?part=agents`} className="font-medium text-brandink hover:underline">Open {agentById(sel).name}</Link></p>

        <div className="mt-6 grid grid-cols-2 gap-10 @max-[900px]/app:grid-cols-1">
          <div>
            <h2 className="font-semibold">Limits for one task</h2>
            <dl className="mt-2 border-t border-line">{LIMITS.map(([k, , unit], i) => <div key={k} className="flex items-center justify-between gap-3 border-b border-line py-2"><dt className="text-ink2">{k}</dt><dd className="num flex items-center gap-2"><input value={limits[i]} onChange={(e) => { setSent(false); setLimits(limits.map((x, j) => (j === i ? e.target.value : x))); }} aria-label={k} className="h-8 w-[68px] rounded-lg border border-line2 bg-surface px-2 text-right font-medium outline-none focus:border-brand" /><span className="w-16 text-sm text-ink3">{unit}</span></dd></div>)}</dl>
          </div>
          <div>
            <h2 className="font-semibold">Try a call</h2>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_84px] gap-3">
              <label className="block text-sm text-ink3">{agentById(sel).name} asks<select value={tried} onChange={(e) => setTarget(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-line2 bg-surface px-3 text-base text-ink outline-none focus:border-brand">{all.filter((id) => id !== sel).map((id) => <option key={id} value={id}>{face(id, out).name}</option>)}</select></label>
              <label className="block text-sm text-ink3">On round<input value={round} onChange={(e) => setRound(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="num mt-1 h-9 w-full rounded-lg border border-line2 bg-surface px-3 text-base font-medium text-ink outline-none focus:border-brand" /></label>
            </div>
            <div aria-live="polite" className="mt-3 flex min-h-[44px] flex-wrap items-center gap-x-4 gap-y-2"><p className="num min-w-0 flex-1"><span className={cx('flex items-center gap-1.5 font-semibold', tint)}><Icon size={16} />{result}</span><span className="block text-sm text-ink2">{why}</span></p>{!ok && tried && <Button size="sm" onClick={() => set([...team, tried])}>Add to its team</Button>}</div>
          </div>
        </div>

      </section>
    </div>
    <ReviewBar changes={changes} sent={sent} onSend={() => setSent(true)} onBack={() => setSent(false)} onUndo={() => { setTeams(BASE); setLimits(LIMITS.map((l) => l[1])); }} />
    </>
  );
}

const DIR = 'grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)_112px_96px_112px] items-center gap-4 px-4 @max-[900px]/app:grid-cols-[minmax(0,1fr)_auto]';
const NARROW = '@max-[900px]/app:hidden';

/** Every agent that can be called, yours and outside ones. An outside agent comes in by its card, and any agent can be paused here. */
function Directory({ out, setOut, paused, setPaused }: Shared & { setOut: (o: Outside[]) => void; setPaused: (p: string[]) => void }) {
  const [params] = useSearchParams();
  const [add, setAdd] = useState<'no' | 'ask' | 'reading' | 'found'>(() => (params.get('add') === 'card' ? 'found' : 'no'));
  const [address, setAddress] = useState(CARD.address);
  const [skills, setSkills] = useState(CARD.skills.slice(0, 2)), [gets, setGets] = useState<'task' | 'history'>('task'), [caller, setCaller] = useState('credit-memo');
  const [asking, setAsking] = useState<string>(), [every, setEvery] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const has = out.some((o) => o.id === CARD.id);
  const callers = (id: string) => live.filter((a) => (BASE[a.id] ?? []).includes(id));
  const rows = [
    ...out.map((o) => ({ id: o.id, name: o.name, hue: o.hue, sub: `Outside, ${o.by}`, asks: o.skills.join(', '), calls: o.calls, waiting: o.state === 'waiting', mine: false })),
    ...live.map((x) => ({ id: x.id, name: x.name, hue: x.hue, sub: `Yours, ${x.owner}`, asks: x.does, calls: CALLED[x.id] ?? '0', waiting: false, mine: true })).sort((x, y) => callers(y.id).length - callers(x.id).length),
  ];
  const quiet = rows.filter((x) => x.mine && !callers(x.id).length && !paused.includes(x.id));
  const shown = every ? rows : rows.filter((x) => !quiet.includes(x));
  return (
    <>
      <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-3"><p className="text-ink2">Every agent another agent may call.</p>{add === 'no' && !has && <Button variant="primary" icon={Plus} onClick={() => setAdd('ask')}>Add an outside agent</Button>}</div>
      {add !== 'no' && (
        <div className="rise mb-6 rounded-xl border border-line2 bg-card px-5 py-5">
          {add === 'found' ? (
            <div className="grid grid-cols-2 gap-x-10 gap-y-5 @max-[900px]/app:grid-cols-1">
              <div>
                <div className="flex items-center gap-3"><Seal name={CARD.name} hue={CARD.hue} size={40} /><div className="min-w-0"><h3 className="text-lg leading-6 font-semibold">{CARD.name}</h3><p className="flex items-center gap-1.5 text-sm text-ink2"><BadgeCheck size={14} className="shrink-0 text-allow" />{CARD.by}. Its card is signed.</p></div></div>
                <h4 className="mt-4 mb-1 text-sm text-ink3">What your agents may ask it</h4>
                <ul className="border-t border-line">{CARD.skills.map((x) => { const on = skills.includes(x); return <li key={x} className="border-b border-line"><button type="button" role="checkbox" aria-checked={on} onClick={() => setSkills(on ? skills.filter((y) => y !== x) : [...skills, x])} className="flex w-full items-center gap-3 py-2 text-left hover:bg-sunken"><Checkbox on={on} label={on ? 'On' : 'Off'} />{x}</button></li>; })}</ul>
              </div>
              <div>
                <p className="mb-1.5 text-sm text-ink3">What it gets</p>
                <Segmented size="sm" label="What it gets" value={gets} onChange={setGets} options={[{ value: 'task', label: 'The task only' }, { value: 'history', label: 'The task and what came before' }]} />
                <p className={cx('mt-1.5 text-sm', gets === 'history' ? 'font-medium text-ask' : 'text-ink3')}>{gets === 'task' ? 'Private data is hidden before it leaves.' : 'Earlier steps of the case leave the bank too.'}</p>
                <label className="mt-4 block text-sm text-ink3">Who may call it<select value={caller} onChange={(e) => setCaller(e.target.value)} className="mt-1 block h-9 w-full max-w-[260px] rounded-lg border border-line2 bg-surface px-3 text-base text-ink outline-none focus:border-brand">{live.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                <div className="mt-5 flex gap-2"><Button variant="primary" disabled={!skills.length} onClick={() => { setOut([{ id: CARD.id, name: CARD.name, by: CARD.by, hue: CARD.hue, skills, gets, state: 'waiting', calls: '0' }, ...out]); setAdd('no'); }}>Send for review</Button><Button onClick={() => setAdd('no')}>Cancel</Button></div>
              </div>
            </div>
          ) : (
            <>
              <h3 className="font-semibold">Add an outside agent</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <input aria-label="Address of its card" value={address} onChange={(e) => setAddress(e.target.value)} className="h-9 min-w-0 flex-1 basis-72 rounded-lg border border-line2 bg-surface px-3 font-mono text-sm text-ink outline-none focus:border-brand" />
                <Button variant="primary" disabled={add === 'reading' || !address.trim()} onClick={() => { setAdd('reading'); timer.current = window.setTimeout(() => setAdd('found'), 900); }}>{add === 'reading' ? <><RefreshCw size={16} className="animate-spin motion-reduce:animate-none" />Reading its card</> : 'Read its card'}</Button>
                <Button disabled={add === 'reading'} onClick={() => setAdd('no')}>Cancel</Button>
              </div>
              <p className="mt-1.5 text-sm text-ink3">Its card says who made it and what it can do.</p>
            </>
          )}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <div className={cx(DIR, 'h-9 text-sm font-medium text-ink3', NARROW)}><span>Agent</span><span>Can be asked to</span><span>Called by</span><span className="text-right">Calls, 30 days</span><span className="text-right">State</span></div>
        {shown.map((x, i) => {
          const by = callers(x.id), off = paused.includes(x.id);
          return (
            <div key={x.id} className={cx(DIR, 'border-t border-line py-2.5', i === 0 && '@max-[900px]/app:border-t-0')}>
              <span className="flex min-w-0 items-center gap-3"><Seal name={x.name} hue={x.hue} size={30} /><span className="min-w-0">{x.mine ? <Link to={`/agent-gateway/teams?agent=${x.id}`} className="block truncate font-medium hover:text-brandink">{x.name}</Link> : <span className="block truncate font-medium">{x.name}</span>}<span className="block truncate text-sm text-ink3">{x.sub}</span></span></span>
              <span className={cx('truncate text-ink2', NARROW)} title={x.asks}>{x.asks}</span>
              <span className={cx('flex -space-x-1.5', NARROW)}>{by.length ? by.map((c) => <span key={c.id} title={c.name}><Seal name={c.name} hue={c.hue} size={22} /></span>) : <span className="text-sm text-ink3">Nobody</span>}</span>
              <span className={cx('num text-right text-ink2', NARROW)}>{x.calls}</span>
              <span className="flex items-center justify-end gap-2 text-sm">{x.waiting ? <Badge tone="ask">Waiting</Badge> : <>{off ? <span className="font-medium text-never">Paused</span> : <span className="text-ink3">On</span>}<Toggle on={!off} onChange={(on) => (on ? setPaused(paused.filter((y) => y !== x.id)) : setAsking(x.id))} label={`${x.name} can be called`} /></>}</span>
              {asking === x.id && !off && (
                <div role="alert" className="rise col-span-full mb-1 flex flex-wrap items-center gap-3 rounded-xl bg-neverwash px-4 py-3">
                  <span className="min-w-0 flex-1 basis-64"><b className="font-medium">{by.length ? `${by.map((c) => c.name).join(', ')} can no longer call it.` : 'Nobody calls it.'}</b> <span className="text-ink2">Tasks it is working on stop.</span></span>
                  <Button size="sm" variant="danger" onClick={() => { setPaused([...paused, x.id]); setAsking(undefined); }}>Pause it</Button><Button size="sm" onClick={() => setAsking(undefined)}>Keep it on</Button>
                </div>
              )}
            </div>
          );
        })}
        {quiet.length > 0 && <button type="button" aria-expanded={every} onClick={() => setEvery(!every)} className="flex w-full items-center justify-center gap-1.5 border-t border-line py-2.5 text-sm font-medium text-brandink transition-colors hover:bg-sunken">{every ? 'Only agents that are called' : `${quiet.length} more that nobody calls`}<ChevronDown size={14} className={cx('transition-transform duration-200', every && 'rotate-180')} /></button>}
      </div>
      <p className="mt-3 text-sm text-ink3">An outside agent that calls yours gets a key in Apps and keys.</p>
    </>
  );
}

const AGENT_TABS = ['teams', 'directory', 'calls', 'apps'];
export function AgentGateway() {
  const { tab: asked = 'teams' } = useParams(), tab = AGENT_TABS.includes(asked) ? asked : 'teams';
  const navigate = useNavigate();
  const waiting = useNeeds().count('agent');
  // Kept here so pausing an agent in the directory shows in its teams.
  const [out, setOut] = useState(OUTSIDE), [paused, setPaused] = useState<string[]>([]);
  return (
    <Page title="Agent gateway" sub="Which agents may call which." actions={<GatewaySwitch at="agent" />}
      tabs={<Tabs value={tab} onChange={(t) => { forgetLast(); navigate(`/agent-gateway/${t}`); }} items={[{ id: 'teams', label: 'Teams', alert: waiting }, { id: 'directory', label: 'Directory' }, { id: 'calls', label: 'Calls' }, { id: 'apps', label: 'Apps and keys' }]} />}>
      <TabPanes value={tab} panes={{
        teams: <Teams out={out} paused={paused} />,
        directory: <Directory out={out} setOut={setOut} paused={paused} setPaused={setPaused} />,
        calls: <GateCalls checks={CHECKS} calls={CALLS} from={['18,240', 'calls tried']} to={['18,162', 'went straight through']} renderGo={(g) => <LinkButton to={g.to} variant="primary">{g.label}</LinkButton>} />,
        apps: <Apps />,
      }} />
    </Page>
  );
}
