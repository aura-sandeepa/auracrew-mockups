import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Circle, CircleAlert, FileText, Hand, History, Lock, MessageSquare, MonitorUp, RefreshCw, Share2, Table2, type LucideIcon } from 'lucide-react';
import { agentById } from '../data';
import { AgentName, Badge, Button, cx, Page, Person, SearchField, Segmented, Stat, Tabs } from '../ui/kit';
import { BarRow } from '../ui/charts';
import { Seal } from '../ui/Seal';
import { Retry, useScreenState, withoutCounts } from '../ui/states';
import { ArtifactsEmpty } from './Empty';
import { ArtifactsLoading } from './Loading';

const ITEMS = [
  { id: 'sme-pipeline', name: 'SME lending pipeline', kind: 'Live page', v: 'v6', by: 'credit-memo', fresh: 'Refreshed 09:30', note: '2 comments' },
  { id: 'aml-board', name: 'Open AML cases, board pack', kind: 'Live page', v: 'v11', by: 'aml-triage', fresh: 'Refreshed 08:00', note: '' },
  { id: 'rejects', name: 'Why payments were rejected', kind: 'Live page', v: 'v3', by: 'payment-repair', fresh: 'Refreshed 09:30', note: '' },
  { id: 'memo', name: 'Credit memo, Fjordline Seafood', kind: 'Document', v: 'v1', by: 'credit-memo', fresh: '17 Dec 2026, 09:35', note: '' },
  { id: 'liq', name: 'November liquidity return', kind: 'Spreadsheet', v: 'v4', by: 'reg-reporting', fresh: '16 Dec 2026, 16:02', note: '' },
  { id: 'cov', name: 'Covenant results, Q3', kind: 'Spreadsheet', v: 'v2', by: 'covenant-watch', fresh: '17 Dec 2026, 08:06', note: '' },
];

const AGES = ['0 to 3 days', '4 to 10 days', 'Over 10 days'];
const CASES: [string, number[]][] = [['High', [6, 5, 3]], ['Medium', [9, 6, 1]], ['Low', [5, 3, 0]]];
const grid = 'num w-full text-left text-sm [&_td]:border-t [&_td]:border-line [&_td]:py-1.5 [&_th]:pb-1.5 [&_th]:font-medium [&_th]:text-ink3';

/** What is really on the page, cropped. The finding comes first, as it does when you open it. */
function Preview({ id, big }: { id: string; big?: boolean }) {
  if (id === 'sme-pipeline') return (
    <><Finding big={big}>€25.3M is moving through SME lending</Finding>
      {big && <div className="mt-5 flex flex-wrap gap-x-10 gap-y-3"><Stat label="Open applications" value="61" /><Stat label="Median days to offer" value="4.2" delta="−3.1 since June" good /><Stat label="Accepted offers" value="74%" delta="+5 pts" good /></div>}
      <div className={big ? 'mt-6' : 'mt-3'}>{STAGES.slice(0, big ? 5 : 3).map(([s, v]) => <BarRow key={s} label={s} value={v} max={8.4} display={v.toFixed(1)} />)}</div>
      {big && <table className={cx(grid, 'mt-6 text-base')}><thead><tr><th>Waiting for an officer</th><th className="text-right">Amount</th><th className="text-right">Waiting</th></tr></thead><tbody>{[['Sund & Søn Oysters', '€290,000', '3 days'], ['Nordlys Bygg AS', '€350,000', '1 day'], ['Fjordline Seafood AS', '€480,000', '4 min']].map((r) => <tr key={r[0]}><td className="font-medium">{r[0]}</td><td className="text-right text-ink2">{r[1]}</td><td className="text-right text-ink2">{r[2]}</td></tr>)}</tbody></table>}</>
  );
  if (id === 'aml-board') return (
    <><Finding>38 cases are open, 4 for more than 10 days</Finding>
      <div className="num mt-3 grid grid-cols-[56px_repeat(3,1fr)] gap-0.5 text-xs"><span />{AGES.map((g) => <span key={g} className="pb-1 text-ink3">{g}</span>)}
        {CASES.map(([risk, n]) => [<span key={risk} className="self-center text-ink2">{risk}</span>, ...n.map((v, i) => <span key={risk + i} className="grid h-7 place-items-center rounded-[3px] font-medium" style={{ background: `color-mix(in oklab, var(--s1) ${v * 5}%, var(--card))` }}>{v}</span>)])}</div></>
  );
  if (id === 'rejects') return (
    <><Finding>A missing BIC causes 41% of rejects</Finding><div className="mt-3">{([['Missing BIC', 41], ['Name mismatch', 24], ['Closed account', 19], ['Wrong format', 16]] as const).map(([n, v]) => <BarRow key={n} label={n} value={v} max={41} display={`${v}%`} />)}</div></>
  );
  if (id === 'memo') return (
    <><Finding>Lend €480,000 for 24 months at 3.10% over EURIBOR 3M</Finding>
      <p className="mt-3 text-ink2">Fjordline buys and freezes whitefish for export. It needs stock before the spring season and repays from summer sales.</p><p className="mt-3 text-ink2">Cash flow covers debt 1.62 times against a policy minimum of 1.25. One buyer takes 38% of volume, above our guideline of 30%.</p></>
  );
  if (id === 'liq') return (
    <><Finding>Liquidity coverage is 154%, down 6 points</Finding>
      <table className={cx(grid, 'mt-3')}><thead><tr><th>€ million</th><th className="text-right">Oct</th><th className="text-right">Nov</th></tr></thead><tbody>{[['Liquid assets', '421.3', '412.6'], ['Net outflows', '263.3', '268.1'], ['Coverage', '160%', '154%']].map((r) => <tr key={r[0]}><td>{r[0]}</td><td className="text-right text-ink2">{r[1]}</td><td className="text-right font-medium">{r[2]}</td></tr>)}</tbody></table></>
  );
  return (
    <><Finding>1 of 14 borrowers is close to a breach</Finding>
      <table className={cx(grid, 'mt-3')}><thead><tr><th>Debt service</th><th className="text-right">Result</th><th className="text-right">Limit</th></tr></thead><tbody>{[['Ekra Transport', '1.22', '1.20'], ['Brattvik Marine', '1.91', '1.25'], ['Havgard Bakeri', '2.04', '1.25']].map((r, i) => <tr key={r[0]}><td>{r[0]}</td><td className={cx('text-right font-medium', i === 0 && 'text-ask')}>{r[1]}×</td><td className="text-right text-ink2">{r[2]}×</td></tr>)}</tbody></table></>
  );
}
function Finding({ big, children }: { big?: boolean; children: ReactNode }) {
  return <p className={cx('font-medium text-balance', big ? 'text-title leading-tight' : 'text-lg leading-5')}>{children}</p>;
}
const KIND: Record<string, LucideIcon> = { 'Live page': RefreshCw, Document: FileText, Spreadsheet: Table2 };

export function ArtifactsScreen() {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const kinds: Record<string, string> = { live: 'Live page', doc: 'Document', sheet: 'Spreadsheet' };
  const rows = ITEMS.filter((i) => (tab === 'all' || i.kind === kinds[tab]) && i.name.toLowerCase().includes(q.toLowerCase()));
  const { state, retry } = useScreenState();
  const failed = state === 'error';
  const lead = rows.length > 2 && rows[0].id === 'sme-pipeline';
  if (state === 'empty') return <ArtifactsEmpty />;
  return (
    <Page title="Artifacts" sub="Pages, documents and sheets the crew has made. Live pages refresh from your systems each time someone opens them."
      actions={<SearchField placeholder="Search artifacts" value={q} onChange={setQ} className="w-60" />}
      tabs={<Tabs value={tab} onChange={setTab} items={withoutCounts([{ id: 'all', label: 'All', count: 6 }, { id: 'live', label: 'Live pages', count: 3 }, { id: 'doc', label: 'Documents', count: 1 }, { id: 'sheet', label: 'Spreadsheets', count: 2 }], state === 'loading')} />}>
      {state === 'loading' ? <ArtifactsLoading /> : <div className="grid grid-cols-3 gap-x-6 gap-y-8 @max-[1000px]/app:grid-cols-2 @max-[720px]/app:grid-cols-1">
        {rows.map((i, n) => {
          const big = lead && n === 0, Icon = KIND[i.kind], a = agentById(i.by);
          const old = failed && big, blank = failed && i.id === 'aml-board';
          if (blank) return (
            <div key={i.id} role="alert" className="flex min-w-0 flex-col">
              <div className="flex h-[204px] flex-col items-start rounded-xl border border-line2 bg-card px-5 py-4">
                <p className="flex items-start gap-2 text-lg leading-5 font-medium"><CircleAlert size={16} className="mt-0.5 shrink-0 text-never" />This page has nothing to show</p>
                <p className="mt-2 text-ink2">Core Banking did not answer. We keep no older copy, because this page holds customer names.</p>
                <span className="mt-auto"><Retry size="sm" primary={false} onClick={retry} /></span>
              </div>
              <span className="mt-3 flex items-center gap-3 px-0.5"><Seal name={a.name} hue={a.hue} size={28} /><span className="min-w-0"><span className="block truncate font-medium">{i.name}</span><span className="num text-sm text-never">Refresh failed at 09:40</span></span></span>
            </div>
          );
          return (
            <Link key={i.id} to="/artifacts/sme-pipeline" className={cx('group flex min-w-0 flex-col', big && 'col-span-2 row-span-2 @max-[720px]/app:col-span-1')}>
              <span className={cx('relative block flex-1 overflow-hidden rounded-xl border border-line bg-card transition-colors group-hover:border-line2', big ? 'min-h-[440px] px-8 py-8 @max-[720px]/app:px-5' : 'h-[204px] flex-none px-5 py-4')}>
                {old && <span className="-mx-8 -mt-7 mb-6 flex items-center gap-3 bg-askwash px-8 py-3 @max-[720px]/app:-mx-5 @max-[720px]/app:px-5"><History size={16} className="shrink-0 text-ask" /><span><b className="font-semibold">Figures from 08:30.</b> <span className="text-ink2">Core Banking did not answer at 09:40. We try again every 5 minutes.</span></span></span>}
                <Preview id={i.id} big={big} />
                <span className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-card to-transparent" />
              </span>
              <span className="mt-3 flex items-center gap-3 px-0.5">
                <Seal name={a.name} hue={a.hue} size={28} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium group-hover:text-brandink">{i.name}</span><span className="num flex items-center gap-1.5 truncate text-sm text-ink3"><Icon size={12} className="shrink-0" />{i.kind}, {i.v}, {old ? 'refreshed 08:30' : i.fresh.replace('Refreshed', 'refreshed')}</span></span>
                {i.note && <span className="num flex shrink-0 items-center gap-1 text-sm text-ink2"><MessageSquare size={14} />{i.note}</span>}
              </span>
            </Link>
          );
        })}
      </div>}
      {!rows.length && <p className="py-16 text-center text-ink3">Nothing by that name. Clear the search to see everything.</p>}
    </Page>
  );
}

const STAGES: [string, number, number][] = [['Application', 8.4, 21], ['Credit file', 6.1, 14], ['With officer', 3.2, 6], ['Offer sent', 4.7, 11], ['Signed', 2.9, 9]];
const COMMENTS = [
  { n: 1, who: 'Jonas Feld', at: '8 min', text: 'Can we split this by branch?', agent: 'Added a branch filter in version 6.' },
  { n: 2, who: 'Anders Rehn', at: '1 h', text: 'Nordlys was declined yesterday, so it should leave this list.', agent: '' },
];

export function ArtifactScreen() {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-5">
        <Link to="/artifacts" aria-label="Back to artifacts" className="grid size-8 place-items-center rounded-lg text-ink3 hover:bg-canvas"><ArrowLeft size={16} /></Link>
        <h1 className="truncate text-lg font-semibold">SME lending pipeline</h1><Badge>Version 6</Badge>
        <span className="num flex items-center gap-1.5 text-sm text-ink3 @max-[900px]/app:hidden"><RefreshCw size={14} />Refreshed 09:30 from Core Banking and Salesforce</span>
        <div className="ml-auto flex gap-2"><Button size="sm" variant="ghost" icon={Lock}>SME Lending only</Button><Button size="sm" variant="primary" icon={Share2}>Share</Button></div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="scroll min-w-0 flex-1 bg-canvas p-8">
          <div className="mx-auto max-w-[800px] rounded-xl border border-line bg-card px-10 py-8">
            <h2 className="text-title font-semibold">€25.3M is moving through SME lending</h2>
            <p className="mt-1 text-ink2">Six files wait for an officer. Two of them are past their promised date.</p>
            <div className="mt-6 flex flex-wrap gap-x-12 gap-y-4"><Stat label="Open applications" value="61" /><Stat label="Median days to offer" value="4.2" delta="−3.1 since June" good /><Stat label="Accepted offers" value="74%" delta="+5 pts" good /></div>
            <div className="relative mt-8">
              <h3 className="mb-2 font-semibold">Amount at each stage, € million</h3>
              <Pin n={1} className="top-0 left-[250px]" />
              {STAGES.map(([s, v, n]) => <BarRow key={s} label={<span>{s}<span className="num ml-2 text-sm text-ink3">{n} files</span></span>} value={v} max={8.4} display={v.toFixed(1)} />)}
            </div>
            <div className="relative mt-8">
              <h3 className="mb-2 font-semibold">Waiting for an officer</h3>
              <Pin n={2} className="top-[118px] -left-7" />
              <table className="num w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
                <thead><tr><th>Company</th><th>Amount</th><th>Waiting</th><th>Recommendation</th></tr></thead>
                <tbody>{[['Fjordline Seafood AS', '€480,000', '4 min', 'Lend'], ['Nordlys Bygg AS', '€350,000', '1 day', 'Refer'], ['Sund & Søn Oysters', '€290,000', '3 days', 'Lend']].map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={cx(i === 0 && 'font-medium')}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
        </div>
        <aside className="flex w-[320px] shrink-0 flex-col border-l border-line @max-[1000px]/app:hidden">
          <h2 className="flex items-center gap-2 px-5 pt-5 pb-1 font-semibold"><MessageSquare size={16} />Comments</h2>
          <ul className="scroll min-h-0 flex-1 px-5">
            {COMMENTS.map((c) => (
              <li key={c.n} className="border-b border-line py-4 last:border-0">
                <div className="flex items-center gap-2"><Person name={c.who} size={24} /><b className="font-medium">{c.who}</b><span className="text-sm text-ink3">{c.at}</span><span className="num ml-auto grid size-5 place-items-center rounded-full bg-brand text-2xs font-semibold text-white">{c.n}</span></div>
                <p className="mt-1.5">{c.text}</p>
                {(c.agent || sent) && <p className="mt-2 flex gap-2 text-ink2"><Seal name="Credit Memo" hue={292} size={20} />{c.agent || 'On it. Version 7 will be ready in a minute.'}</p>}
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-5"><Button variant="primary" className="w-full" disabled={sent} onClick={() => setSent(true)}>{sent ? 'Sent to Credit Memo' : 'Ask Credit Memo to fix open comments'}</Button></div>
        </aside>
      </div>
    </div>
  );
}
function Pin({ n, className }: { n: number; className: string }) {
  return <span aria-label={`Comment ${n}`} className={cx('num absolute grid size-6 place-items-center rounded-full rounded-bl-none bg-brand text-xs font-semibold text-white shadow-pop', className)}>{n}</span>;
}

/** Invented public-register pages, one for each step the agent has taken. Always light: it is someone else's website. */
const TITLES = ['Search the register', 'Title extracts', 'Property reference', 'Confirm who you are'];
export function PortalPreview({ compact, step = 3 }: { compact?: boolean; step?: number }) {
  const field = 'mt-1 flex h-9 items-center rounded border border-[#b9c6c0] bg-white px-3';
  const go = 'mt-4 grid h-10 place-items-center rounded-md bg-[#2b6a4f] font-medium text-white';
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-card px-3 text-sm text-ink3"><Lock size={12} />landregistry.example/titles{['', '/extracts', '/reference', '/sign-in'][step]}<span className={cx('ml-auto flex items-center gap-1.5 font-medium', step === 3 ? 'text-never' : 'text-ink2')}>{step === 3 ? <><Circle size={12} fill="currentColor" />Live</> : 'Replay'}</span></div>
      <div className={cx('flex min-h-0 flex-1 flex-col bg-[#eef2f0] text-[#1d2b2a]', compact && 'min-h-[264px]')}>
        {!compact && <div className="flex h-14 shrink-0 items-center gap-8 bg-[#2b6a4f] px-8 text-white"><b className="text-lg font-semibold">Land Registry</b><span className="font-medium underline underline-offset-4">Titles</span><span className="opacity-85">Plans</span><span className="opacity-85">Fees</span><span className="ml-auto opacity-85">Norsk</span></div>}
        <div className="grid flex-1 place-items-center px-6 py-6">
          <div className={cx('w-full rounded-lg border border-[#d3ddd8] bg-white', compact ? 'max-w-[380px] p-6' : 'max-w-[440px] p-8')}>
            {compact && <p className="text-sm font-semibold text-[#2b6a4f]">Land Registry</p>}
            <p className={cx('font-semibold', compact ? 'mt-1 text-2xl leading-6' : 'text-3xl leading-7')}>{TITLES[step]}</p>
            {step === 0 && <><p className="mt-2 text-[#51605f]">Find a property by address, owner or reference.</p><div className={field}>Hallberg Fastigheter</div><div className={go}>Search</div></>}
            {step === 1 && <ul className="mt-4 divide-y divide-[#d3ddd8] border-y border-[#d3ddd8]">{['Title extract, current owner', 'Title extract, ten years', 'Mortgages and charges'].map((x, i) => <li key={x} className={cx('px-3 py-3', i === 0 && 'bg-[#e3efe9] font-medium')}>{x}</li>)}</ul>}
            {step === 2 && <><p className="mt-4 font-medium">Property reference</p><div className={cx(field, 'num')}>Norrtälje 4:118</div><div className={go}>Continue</div></>}
            {step === 3 && <><p className="mt-1.5 text-[#51605f]">Title extracts are open to signed-in users. Use BankID on your phone.</p>{!compact && <div className="num mt-4 rounded bg-[#eef2f0] px-3 py-3 text-sm">Norrtälje 4:118, title extract, current owner</div>}<div className={go}>Continue with BankID</div></>}
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS: { t: string; at: string; state: 'done' | 'now' | 'next' }[] = [
  { t: 'Open the Land Registry portal', at: '09:04:11', state: 'done' },
  { t: 'Choose title extracts', at: '09:04:19', state: 'done' },
  { t: 'Enter the property reference', at: '09:04:32', state: 'done' },
  { t: 'Sign in with BankID', at: 'Needs you', state: 'now' },
  { t: 'Download the ownership extract', at: '', state: 'next' },
  { t: 'File it in the case archive', at: '', state: 'next' },
];

export function BrowserScreen() {
  const [mine, setMine] = useState(false);
  const [step, setStep] = useState(3);
  const live = step === 3;
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-5"><Link to="/inbox?item=login" aria-label="Back to inbox" className="grid size-8 place-items-center rounded-lg text-ink3 hover:bg-select"><ArrowLeft size={16} /></Link><h1 className="truncate text-lg font-semibold">Browser session, Hallberg Fastigheter</h1><Badge tone={mine ? 'brand' : 'ask'} className="@max-[720px]/app:hidden">{mine ? 'You have control' : 'Paused for you'}</Badge>
        <div className="ml-auto"><Button size="sm" variant={mine ? 'secondary' : 'primary'} icon={mine ? Check : MonitorUp} onClick={() => { setMine(!mine); setStep(3); }}>{mine ? 'Give control back' : 'Take control'}</Button></div></header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col bg-canvas p-5 pb-3 @max-[720px]/app:p-3">
          <div className={cx('min-h-0 flex-1 overflow-hidden rounded-xl border-2', mine ? 'border-brand' : 'border-line2')}><PortalPreview step={step} /></div>
          <div className="mt-3 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
            <Segmented size="sm" label="View" value={live ? 'live' : 'replay'} onChange={(v) => setStep(v === 'live' ? 3 : 0)} options={[{ value: 'live', label: 'Live' }, { value: 'replay', label: 'Replay' }]} />
            <input type="range" min={0} max={3} value={step} disabled={mine} onChange={(e) => setStep(Number(e.target.value))} aria-label="Step to show" aria-valuetext={STEPS[step].t} className="min-w-32 flex-1 accent-[var(--brand)]" />
            <span className="num w-[280px] truncate text-sm text-ink2">{live ? 'Now: ' : `${STEPS[step].at} `}{STEPS[step].t}</span>
          </div>
          <p className="mt-2 flex shrink-0 items-start gap-2 text-sm text-ink3"><Lock size={14} className="mt-0.5 shrink-0" />{mine ? 'The agent cannot see the screen or your typing until you give control back.' : 'The session is recorded. Passwords and codes are blacked out in the recording.'}</p>
        </div>
        <aside className="scroll w-[330px] shrink-0 border-l border-line px-5 py-5 @max-[900px]/app:hidden">
          <AgentName id="kyc-refresh" size={32} sub="Three-year refresh, step 4 of 9" />
          <ol className="mt-6">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative flex gap-3 pb-5 last:pb-0">
                {i < STEPS.length - 1 && <span className="absolute top-6 bottom-0 left-[9.5px] w-px bg-line2" />}
                <span className={cx('grid size-5 shrink-0 place-items-center rounded-full', s.state === 'done' ? 'bg-allowwash text-allow' : s.state === 'now' ? 'bg-askwash text-ask' : 'border border-line2')}>{s.state === 'done' ? <Check size={12} strokeWidth={3} /> : s.state === 'now' && <Hand size={12} />}</span>
                <span><span className={cx('block font-medium', s.state === 'next' && 'font-normal text-ink3', i === step && !live && 'text-brandink')}>{s.t}</span>{s.at && <span className={cx('num block text-sm', s.state === 'now' ? 'text-ask' : 'text-ink3')}>{s.at}</span>}</span>
              </li>
            ))}
          </ol>
          <div className="mt-8 border-t border-line pt-5"><h2 className="font-semibold">Where it may go</h2><ul className="mt-2 space-y-1.5 text-ink2"><li className="flex items-center gap-2"><Check size={16} className="text-allow" />landregistry.example</li><li className="flex items-center gap-2"><Check size={16} className="text-allow" />companies.example</li></ul><p className="mt-2 text-sm text-ink3">Every other site is blocked for this agent.</p></div>
        </aside>
      </div>
    </div>
  );
}
