import { useState } from 'react';
import { Check, ChevronDown, CircleCheck, Download, Link2, Plus, FileCheck, ShieldCheck, X } from 'lucide-react';
import { AGENTS, agentById } from '../data';
import { AgentName, Badge, Button, cx, LinkButton, Page, Person, SearchField, Section, Segmented, Stat, Tabs, type Tone } from '../ui/kit';
import { Columns, Legend, LineChart } from '../ui/charts';
import { Seal } from '../ui/Seal';

/* ── Quality: a tab in Monitoring ── */

const CHECKS = ['Backed by a source', 'Follows policy', 'Stays in mandate', 'No private data', 'Treats people fairly'];
const SCORES: Record<string, (number | null)[]> = {
  'credit-memo': [98, 96, 100, 100, 97], 'aml-triage': [95, 91, 100, 99, 94], 'kyc-refresh': [97, 95, 100, 98, 96], 'payment-repair': [99, 97, 100, 100, null], disputes: [92, 90, 100, 97, 95], 'covenant-watch': [96, 94, 100, 100, null], collections: [91, 84, 98, 97, 71], 'reg-reporting': [100, 98, 100, 100, null],
};
/** One hue, light to dark; the number is always printed, so colour only helps scanning. */
const cell = (v: number) => ({ background: `color-mix(in oklab, var(--s1) ${Math.round(6 + Math.max(0, 100 - v) * 1.9)}%, var(--surface))` });
const WEEKS = ['1 Oct', '8 Oct', '15 Oct', '22 Oct', '29 Oct', '5 Nov', '12 Nov', '19 Nov', '26 Nov', '3 Dec', '10 Dec', '17 Dec'];
const TREND: Record<string, number[]> = { collections: [94, 95, 94, 93, 94, 93, 92, 92, 91, 91, 90, 88] };

export function QualityBody() {
  const [sel, setSel] = useState<[string, number]>(['collections', 4]);
  const a = agentById(sel[0]), v = SCORES[sel[0]][sel[1]];
  const trend = TREND[sel[0]] ?? WEEKS.map((_, i) => Math.min(100, a.pass - 3 + Math.round(i / 4) + (i % 3 === 1 ? 1 : 0))).map((x, i) => (i === 11 ? a.pass : x));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="max-w-[64ch] text-ink2">Graded nightly. Below its pass mark, an agent pauses.</p><Button icon={Plus}>New test set</Button></div>
      <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-10 @max-[1180px]/app:grid-cols-1">
        <div className="scroll">
          <table className="num w-full min-w-[620px] border-separate border-spacing-0.5 text-left">
            <thead><tr><th className="pb-2 text-sm font-medium text-ink3">Percent passed, last 7 days</th>{CHECKS.map((c) => <th key={c} className="w-[88px] px-1 pb-2 text-center align-bottom text-sm leading-4 font-medium text-ink3">{c}</th>)}</tr></thead>
            <tbody>
              {Object.entries(SCORES).map(([id, row]) => (
                <tr key={id}><td className="pr-3"><AgentName id={id} size={26} /></td>
                  {row.map((s, i) => <td key={i} className="p-0">{s === null ? <span className="grid h-11 place-items-center text-sm text-ink3">n/a</span> : <button type="button" onClick={() => setSel([id, i])} aria-pressed={sel[0] === id && sel[1] === i} aria-label={`${agentById(id).name}, ${CHECKS[i]}: ${s}%`} style={cell(s)} className={cx('grid h-11 w-full place-items-center rounded-md font-medium', s < 80 && 'font-bold', sel[0] === id && sel[1] === i && 'outline-2 outline-brand')}>{s}</button>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-ink3">Stronger colour means more failures.</p>
          <Section title={`${a.name}, all questions`} className="mt-8"><LineChart labels={WEEKS} values={trend} min={70} max={100} unit="%" target={{ value: 80, label: 'Pauses below 80%' }} /></Section>
        </div>
        <aside>
          <div className="flex items-center gap-3"><Seal name={a.name} hue={a.hue} size={40} /><div><h2 className="text-lg font-semibold">{CHECKS[sel[1]]}</h2><p className="text-ink3">{a.name}</p></div><span className="num ml-auto text-title font-semibold">{v}%</span></div>
          {sel[0] === 'collections' && sel[1] === 4 ? (
            <>
              <p className="mt-4">It kept asking for payment after 6 customers described illness or loss. It read “I’ll manage” as a yes.</p>
              <h3 className="mt-6 mb-1 font-semibold">Calls that failed</h3>
              <ul className="border-t border-line">{[['Call 212-07', '“I’m in hospital until Friday”'], ['Call 212-19', '“My husband died in November”'], ['Call 212-26', '“I’ll manage, I skip meals”']].map(([c, q]) => <li key={c} className="border-b border-line py-3"><span className="flex items-center gap-2 font-medium"><X size={16} className="text-never" />{c}</span><span className="block pl-[23px] text-ink2">{q}</span></li>)}</ul>
              <div className="mt-5 rounded-xl bg-canvas p-4"><p className="font-medium">Paused since 08:15 today</p><p className="mt-1 text-ink2">Sofia Brandt’s team is phoning all six customers.</p><div className="mt-3 flex gap-2"><LinkButton to="/monitoring/run" variant="primary">See the run and the fix</LinkButton><LinkButton to="/monitoring/incidents">Open incident</LinkButton></div></div>
            </>
          ) : <p className="mt-4 text-ink2">{v === 100 ? 'Every graded task passed this week.' : `${100 - (v ?? 100)} in every 100 graded tasks failed this week. None were serious enough to pause the agent.`}</p>}
        </aside>
      </div>
    </>
  );
}

/* ── Budgets: a tab in the LLM gateway ── */

const D14 = ['4 Dec', '5 Dec', '6 Dec', '7 Dec', '8 Dec', '9 Dec', '10 Dec', '11 Dec', '12 Dec', '13 Dec', '14 Dec', '15 Dec', '16 Dec', '17 Dec'];
const BUDGET: Record<string, number> = { 'aml-triage': 170, 'credit-memo': 150, 'kyc-refresh': 120, 'document-reader': 90, 'payment-repair': 80, disputes: 70 };

const AT_BUDGET = ['Finish, then wait', 'Use a smaller model', 'Ask me'];
/** Euros for a million tokens, in and out blended. */
const PRICE: Record<string, number> = { 'Claude Opus 5.6': 19, 'Claude Sonnet 5.6': 8, 'Claude Haiku 5.5': 2 };
const RPM = '60';

export function UsageBody() {
  const [asked, setAsked] = useState(true);
  const [budget, setBudget] = useState(BUDGET), [at, setAt] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string>(), [sent, setSent] = useState(false);
  const [rpm, setRpm] = useState<Record<string, string>>({});
  /** The request in the banner is yours to grant, so it takes effect at once. The rest goes to a second person. */
  const [granted, setGranted] = useState(false);
  const base = (id: string) => (granted && id === 'aml-triage' ? 200 : BUDGET[id]);
  const changed = Object.keys(budget).filter((id) => budget[id] !== base(id) || (at[id] && at[id] !== AT_BUDGET[0]) || (rpm[id] ?? RPM) !== RPM);
  const edit = (f: () => void) => { setSent(false); f(); };
  return (
    <>
      <div className="flex flex-wrap gap-x-12 gap-y-4"><Stat label="Tokens, 30 days" value="612M" delta="+19%" /><Stat label="Cost, 30 days" value="€7,460" delta="+17%" /><Stat label="Sent to a smaller model" value="38%" delta="+6 pts" good /><Stat label="Agents near their budget" value={String(Object.keys(budget).filter((id) => agentById(id).tokens / budget[id] > 0.8).length)} /></div>
      <Section title="Tokens a day, millions" className="mt-10" action={<Legend names={['Financial Crime', 'SME Lending', 'Shared', 'Other teams']} />}>
        <Columns labels={D14} names={['Financial Crime', 'SME Lending', 'Shared', 'Other teams']} unit="M" max={40} height={220} limit={{ value: 32, label: 'Alert at 32M' }}
          series={[[7, 3, 2, 7, 11, 11, 12, 12, 4, 3, 12, 13, 13, 6], [4, 1, 1, 4, 4, 5, 4, 4, 1, 1, 5, 5, 5, 2], [4, 2, 1, 4, 4, 4, 5, 4, 2, 1, 5, 5, 4, 2], [5, 2, 2, 6, 5, 6, 5, 6, 2, 2, 6, 6, 7, 3]]} />
      </Section>
      {asked && <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-askwash px-4 py-3"><Person name="Nils Aker" size={28} /><span className="min-w-0 flex-1 basis-72"><b className="font-medium">Nils Aker asks for 200M tokens a month for AML Triage.</b> <span className="text-ink2">Alerts rose 31% after the new monitoring rules.</span></span><Button size="sm" variant="primary" onClick={() => { setAsked(false); setGranted(true); setBudget({ ...budget, 'aml-triage': 200 }); }}>Raise the budget</Button><Button size="sm" onClick={() => setAsked(false)}>Keep 170M</Button></div>}
      <Section title="Monthly budgets" className="mt-8">
        <ul className="border-t border-line">
          {Object.entries(budget).map(([id, b]) => {
            const g = agentById(id), p = Math.min(1, g.tokens / (b || 1)), isOpen = open === id;
            // Used so far, at the pace of the working days behind us.
            const days = Math.round((b - g.tokens) / (g.tokens / 22));
            const cost = (g.tokens * (PRICE[g.model] ?? 8)).toLocaleString('en');
            return (
              <li key={id} className="border-b border-line">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? undefined : id)} className={cx('grid w-full grid-cols-[220px_1fr_190px_16px] items-center gap-5 py-3 text-left transition-colors hover:bg-sunken @max-[720px]/app:grid-cols-[minmax(0,1fr)_16px] @max-[720px]/app:gap-2', isOpen && 'bg-sunken')}>
                  <AgentName id={id} size={28} />
                  <span className="h-2 overflow-hidden rounded-full bg-canvas @max-[720px]/app:col-span-2 @max-[720px]/app:row-start-2" role="img" aria-label={`${Math.round(p * 100)}% used`}><span className={cx('block h-full rounded-full transition-[width] duration-300', p > 0.8 ? 'bg-ask' : 'bg-s1')} style={{ width: `${p * 100}%` }} /></span>
                  <span className="num text-right @max-[720px]/app:col-span-2 @max-[720px]/app:row-start-3 @max-[720px]/app:text-left">{g.tokens}M <span className="text-ink3">of {b}M, {Math.round(p * 100)}%</span>{b !== BUDGET[id] && <Badge tone="brand" className="ml-2">{granted && id === 'aml-triage' && b === 200 ? 'Raised' : 'Changed'}</Badge>}</span>
                  <ChevronDown size={16} className={cx('text-ink3 transition-transform duration-200 @max-[720px]/app:row-start-1 @max-[720px]/app:col-start-2', isOpen && 'rotate-180')} />
                </button>
                <div className="fold" data-open={isOpen} inert={!isOpen}><div className="min-h-0 overflow-hidden">
                  <div className="flex flex-wrap items-end gap-x-8 gap-y-3 px-1 pt-1 pb-4 pl-[240px] @max-[900px]/app:pl-1">
                    <label className="block text-sm text-ink3">Tokens a month<span className="num mt-1 flex h-9 w-[112px] items-center gap-1 rounded-lg border border-line2 bg-surface px-3 text-base text-ink focus-within:border-brand"><input value={b || ''} onChange={(e) => edit(() => setBudget({ ...budget, [id]: Number(e.target.value.replace(/\D/g, '')) || 0 }))} inputMode="numeric" aria-label={`Tokens a month for ${g.name}, in millions`} className="w-full min-w-0 bg-transparent font-medium outline-none" /><span className="text-ink3">M</span></span></label>
                    <label className="block text-sm text-ink3">Requests a minute<input value={rpm[id] ?? RPM} onChange={(e) => edit(() => setRpm({ ...rpm, [id]: e.target.value.replace(/\D/g, '') }))} inputMode="numeric" aria-label={`Requests a minute for ${g.name}`} className="num mt-1 block h-9 w-[88px] rounded-lg border border-line2 bg-surface px-3 text-base font-medium text-ink outline-none focus:border-brand" /></label>
                    <div><p className="mb-1 text-sm text-ink3">At the budget</p><Segmented size="sm" label={`${g.name}: at the budget`} value={at[id] ?? AT_BUDGET[0]} onChange={(v) => edit(() => setAt({ ...at, [id]: v }))} options={AT_BUDGET.map((x) => ({ value: x, label: x }))} /></div>
                    <p className={cx('num basis-full text-sm', days <= 5 ? 'font-medium text-ask' : 'text-ink3')}>{b <= g.tokens ? 'Already over. It would wait now.' : days <= 5 ? `Reaches it in about ${days} ${days === 1 ? 'day' : 'days'}.` : 'Enough for this month.'} <span className="font-normal text-ink3">€{cost} so far.</span></p>
                  </div>
                </div></div>
              </li>
            );
          })}
        </ul>
        {changed.length > 0 && (
          <div role="status" className="rise sticky bottom-4 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line2 bg-surface px-4 py-3 shadow-pop">
            {sent ? <><CircleCheck size={20} className="shrink-0 text-allow" /><span className="min-w-0 flex-1 font-medium">Sent to Anders Rehn</span><Button size="sm" onClick={() => setSent(false)}>Take it back</Button></>
              : <><span className="min-w-0 flex-1 basis-56"><b className="font-medium">{changed.length === 1 ? '1 budget changed.' : `${changed.length} budgets changed.`}</b> <span className="text-ink2">Live when a second person signs.</span></span><Button size="sm" variant="primary" onClick={() => setSent(true)}>Send for review</Button><Button size="sm" onClick={() => { setBudget(Object.fromEntries(Object.keys(BUDGET).map((id) => [id, base(id)]))); setAt({}); setRpm({}); }}>Undo</Button></>}
          </div>
        )}
      </Section>
    </>
  );
}

/* ── Audit trail ── */

const EVENTS: { at: string; who: string; agent?: string; what: string; on: string; res: string; tone: Tone }[] = [
  { at: '09:36:12.408', who: 'Credit Memo', agent: 'credit-memo', what: 'Tried to create a facility offer', on: 'Fjordline Seafood AS', res: 'Held', tone: 'ask' },
  { at: '09:35:58.117', who: 'Payment Repair', agent: 'payment-repair', what: 'Resubmitted payment 55-20466', on: 'Core Banking', res: 'Allowed', tone: 'allow' },
  { at: '09:34:40.902', who: 'Jonas Feld', what: 'Signed as relationship manager', on: 'Fjordline Seafood AS', res: 'Signed', tone: 'allow' },
  { at: '09:19:07.351', who: 'Sanctions Screening', agent: 'screening', what: 'Screened 7 people', on: 'ComplyAdvantage', res: 'Allowed', tone: 'allow' },
  { at: '08:15:00.020', who: 'AuraCrew', what: 'Paused Early Collections', on: 'Below 80% on fair treatment', res: 'Paused', tone: 'never' },
  { at: '08:14:03.776', who: 'Early Collections', agent: 'collections', what: 'Tried to block an account', on: 'Customer 6120-554', res: 'Refused', tone: 'never' },
  { at: '07:02:19.300', who: 'Elin Strand', what: 'Put AML Triage v31 live', on: 'Approved by Anders Rehn', res: 'Changed', tone: 'info' },
];

export function AuditScreen() {
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState('all');
  const [proved, setProved] = useState(false);
  const rows = EVENTS.map((e, i) => ({ ...e, i })).filter((e) => tab === 'all' || (tab === 'agents' ? !!e.agent : tab === 'people' ? !e.agent && e.who !== 'AuraCrew' : e.res === 'Refused' || e.res === 'Held'));
  const e = EVENTS[sel];
  return (
    <Page title="Audit trail" sub="Every call, decision and change. Read only."
      actions={<><SearchField placeholder="Search people, customers or tools" className="w-72" /><Button icon={Download}>Export for the regulator</Button></>}
      tabs={<Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'Everything' }, { id: 'agents', label: 'Agents' }, { id: 'people', label: 'People' }, { id: 'blocked', label: 'Held or refused' }]} />}>
      <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-8 @max-[1180px]/app:grid-cols-1">
        <div>
          <h2 className="mb-2 text-sm text-ink3">Thursday 17 December 2026</h2>
          <ul className="border-t border-line">
            {rows.map((x) => (
              <li key={x.at} className="border-b border-line"><button type="button" onClick={() => { setSel(x.i); setProved(false); }} aria-current={x.i === sel} className={cx('flex w-full items-center gap-3 px-3 py-3 text-left', x.i === sel ? 'bg-select' : 'hover:bg-sunken')}>
                <span className="num w-16 shrink-0 text-sm text-ink3">{x.at.slice(0, 8)}</span>
                {x.agent ? <Seal name={x.who} hue={agentById(x.agent).hue} size={28} /> : x.who === 'AuraCrew' ? <span className="grid size-7 place-items-center rounded-full bg-brandwash text-brandink"><ShieldCheck size={16} /></span> : <Person name={x.who} size={28} />}
                <span className="min-w-0 flex-1"><span className="block truncate"><b className="font-medium">{x.who}</b></span><span className="block text-ink2">{x.what}, {x.on}</span></span>
                <Badge tone={x.tone}>{x.res}</Badge>
              </button></li>
            ))}
          </ul>
        </div>
        <aside className="rounded-xl border border-line bg-card p-5">
          <Badge tone={e.tone}>{e.res}</Badge>
          <h2 className="mt-2 text-xl leading-6 font-semibold">{e.what}</h2>
          <p className="num text-sm text-ink3">17 Dec 2026, {e.at}, by {e.who}</p>
          {sel === 0 ? (
            <>
              <h3 className="mt-5 mb-1.5 font-semibold">Exactly what it asked for</h3>
              <pre className="scroll rounded-lg bg-sunken p-3 font-mono text-xs leading-5">{`facilities.offer
  customer  5590-217
  amount    480000 EUR
  margin    3.10
  term      24 months`}</pre>
              <h3 className="mt-5 mb-1.5 font-semibold">What decided it</h3>
              <ul className="space-y-1.5">{[['Mandate v14', 'Up to €250,000 alone'], ['Guardrail 1', 'Screening passed 09:19'], ['Tool gateway', 'No agent goes over €250,000']].map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span className="font-medium">{k}</span><span className="text-ink2">{v}</span></li>)}</ul>
              <h3 className="mt-5 mb-1.5 font-semibold">On behalf of</h3>
              <p className="text-ink2">Jonas Feld, relationship manager</p>
            </>
          ) : <p className="mt-4 text-ink2">{e.on}. Checked against the mandate and guardrails that were live at the time.</p>}
          <div className="mt-5 border-t border-line pt-4">
            <p className="flex items-center gap-2 font-mono text-xs text-ink3"><Link2 size={14} />{['8f1c…a92e', '41d0…77b3', 'c6e2…05fd', '9ab7…e310', '27f5…4c18', 'd03a…bb61', '5e94…f7a0'][sel]} follows {['41d0…77b3', 'c6e2…05fd', '9ab7…e310', '27f5…4c18', 'd03a…bb61', '5e94…f7a0', 'b18c…2d49'][sel]}</p>
            <Button className="mt-3 w-full" icon={proved ? Check : FileCheck} onClick={() => setProved(true)}>{proved ? 'Unchanged since it was written' : 'Check this record'}</Button>
          </div>
        </aside>
      </div>
    </Page>
  );
}

/* Kept beside the data it checks: fails loudly in dev if a mock agent id is mistyped. */
if (import.meta.env.DEV) for (const id of [...Object.keys(SCORES), ...Object.keys(BUDGET)]) if (!AGENTS.some((a) => a.id === id)) throw new Error(`Unknown mock agent: ${id}`);
