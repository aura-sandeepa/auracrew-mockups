import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, FileText, Lock, Plus, Scale, Search, Table2, type LucideIcon } from 'lucide-react';
import { APPS, agentById } from '../data';
import { AgentName, AppTile, Badge, Button, cx, LinkButton, Page, Person, SearchField, Segmented, Table, type Tone } from '../ui/kit';
import { Spark } from '../ui/charts';
import { Seal } from '../ui/Seal';
import { Bone, BoneTable, Loading, Problem, Retry, useScreenState } from '../ui/states';
import { KnowledgeEmpty, SkillsEmpty } from './Empty';
import { SkillListLoading, SkillLoading } from './Loading';

const SKILLS = [
  { name: 'Write a credit memo', does: 'Structure, tone and evidence rules for SME memos', used: ['credit-memo'], apps: ['docs', 'core'], by: 'Jonas Feld', uses: 412, v: 'v7', when: 'Use when a credit officer needs a recommendation on a business loan.', example: { from: "Credit memo, Fjordline Seafood", lines: ["Lend €480,000 for 24 months at 3.10% over EURIBOR 3M.","Cash flow covers debt 1.62 times against a policy minimum of 1.25.","One buyer takes 38% of volume, above our 30% guideline. Its contract runs to 2029, so we add a yearly review instead of declining."] }, pass: '97%', note: '2.4% of memos changed by an officer', steps: ['Open with the recommendation and the amount. One paragraph.', 'Show each policy test with its result and the limit.', 'If a test fails, explain what makes the risk acceptable, or decline.', 'Link every figure to a document and page.', 'Close with what could change the recommendation within a year.'] },
  { name: 'Spread financials', does: 'Turns any set of accounts into the bank’s standard lines', used: ['credit-memo', 'covenant-watch', 'document-reader'], apps: ['docs'], by: 'Tove Lindahl', uses: 1630, v: 'v12', when: 'Use when accounts need comparing across years or companies.', example: { from: "Brattvik Marine, 2025 accounts", lines: ["Revenue 14.2, cost of goods 8.9, gross profit 5.3 (€ million).","Balance sheet balances at 11.6.","Deferred income estimated from note 14. Marked for a person to check."] }, pass: '97%', note: '212 fields read, 1 corrected', steps: ['Find the income statement, balance sheet and cash flow.', 'Map each line to the standard chart.', 'Check that the balance sheet balances. Stop if it does not.', 'Mark any line you had to estimate.'] },
  { name: 'Explain an AML alert', does: 'Plain summary an investigator can act on', used: ['aml-triage'], apps: ['core', 'comply'], by: 'Elin Strand', uses: 3284, v: 'v9', when: 'Use when an alert is ready for a decision.', example: { from: "Alert 7741-220", lines: ["Four linked accounts sent 214 transfers just under €1,000 in nine days.","The customer has never used these accounts for business payments.","No invoice or contract explains the pattern. Report it."] }, pass: '94%', note: '9 of 171 went to an investigator yesterday', steps: ['Say what happened in two sentences.', 'List what makes it unusual for this customer.', 'List what explains it.', 'Recommend closing, watching or reporting.'] },
  { name: 'Answer a scheme dispute', does: 'Evidence pack for Visa and Mastercard deadlines', used: ['disputes'], apps: ['docs', 'mail'], by: 'Marek Olin', uses: 1188, v: 'v5', when: 'Use when a merchant contests a chargeback.', example: { from: "Order 5518, refused refund", lines: ["Reason: goods not received. Answer due in 6 days.","The courier shows no delivery scan after 2 December.","The merchant has sent no proof of delivery. Keep the chargeback."] }, pass: '93%', note: 'All deadlines met this quarter', steps: ['Find the reason code and its deadline.', 'Collect only the evidence that code asks for.', 'Write the answer in the scheme’s format.'] },
  { name: 'Talk to someone in arrears', does: 'Fair treatment rules and signs of vulnerability', used: ['collections'], apps: ['mail'], by: 'Sofia Brandt', uses: 640, v: 'v14', when: 'Use on every contact with a customer who is late.', example: { from: "Call 212-04", lines: ["“How have things been since we last spoke?”","“You could pay €60 now and the rest in January, or split it over four months. Which is easier?”","“I will note that, and nothing changes until you confirm.”"] }, pass: '88%', note: 'Agent paused after 6 failed calls', steps: ['Ask how things are before asking about money.', 'Hand over to a person at any sign of illness, loss or distress.', 'Offer at least two plans the customer can afford.'] },
];

const DAILY = [9, 3, 2, 10, 11, 12, 12, 13, 3, 2, 14, 13, 15, 6];

export function SkillsScreen() {
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState<'read' | 'history'>('read');
  const s = SKILLS[sel];
  const { state, clear, retry } = useScreenState();
  if (state === 'empty') return <SkillsEmpty />;
  return (
    <div className="flex h-full">
      <section className={cx('scroll w-[352px] shrink-0 border-r border-line px-5 pt-8 pb-8 @max-[900px]/app:w-full', state === 'error' && '@max-[900px]/app:hidden')}>
        <div className="flex items-center justify-between px-2"><h1 className="text-title font-semibold">Skills</h1><Button size="sm" variant="primary" icon={Plus}>New skill</Button></div>
        <p className="mt-1 mb-4 px-2 text-ink3">How your best people do a job, written once for every agent.</p>
        <SearchField placeholder="Search skills" className="mx-2 mb-3" />
        {state === 'loading' ? <SkillListLoading /> : <ul>
          {SKILLS.map((x, i) => (
            <li key={x.name}><button type="button" onClick={() => { setSel(i); if (state === 'error') clear(); }} aria-current={i === sel} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left', i === sel ? 'bg-select' : 'hover:bg-sunken')}>
              <span className="min-w-0 flex-1"><span className="block font-medium">{x.name}</span><span className="block text-sm text-ink3">{x.does}</span></span>
              <span className="flex shrink-0 -space-x-1.5">{x.used.map((id) => <span key={id} className={cx('rounded-full ring-2', i === sel ? 'ring-select' : 'ring-surface')}><Seal name={agentById(id).name} hue={agentById(id).hue} size={24} /></span>)}</span>
            </button></li>
          ))}
        </ul>}
      </section>
      <section className={cx('scroll min-w-0 flex-1', state !== 'error' && '@max-[900px]/app:hidden')}>
        {state === 'loading' ? <div className="mx-auto max-w-[1080px] px-10 pt-8"><SkillLoading /></div> : state === 'error' ? (
          <div className="px-10 pt-8 @max-[720px]/app:px-4 @max-[720px]/app:pt-5"><button type="button" onClick={clear} className="mb-6 hidden items-center gap-2 font-medium text-ink2 @max-[900px]/app:flex"><ArrowLeft size={16} />Skills</button><Problem title={`“${s.name}” did not open`} still={['Agents keep using v7, the version they already have', 'The other skills open as usual']} actions={<Retry onClick={retry} />} code="SK-2093, 17 Dec 09:40"><p>The list loaded, but this skill did not.</p></Problem></div>
        ) : <div className="mx-auto max-w-[1080px] px-10 pt-8 pb-12">
          <div className="flex items-start justify-between gap-4"><h2 className="text-title font-semibold">{s.name}</h2><div className="flex items-center gap-2"><Segmented size="sm" label="View" value={tab} onChange={setTab} options={[{ value: 'read', label: 'Skill' }, { value: 'history', label: 'History' }]} /><Button size="sm">Edit</Button></div></div>
          <p className="mt-1 text-lg text-ink2">{s.when}</p>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_252px] gap-10 @max-[1100px]/app:grid-cols-1">
            {tab === 'read' ? (
              <div className="min-w-0">
                <ol className="border-t border-line text-lg leading-[1.6]">{s.steps.map((x, i) => <li key={x} className="flex gap-4 border-b border-line py-3"><span className="num w-4 shrink-0 text-right font-medium text-ink3">{i + 1}</span>{x}</li>)}</ol>
                <h3 className="mt-8 mb-3 flex items-baseline justify-between gap-3 text-lg font-semibold">What it produces<span className="text-sm font-normal text-ink3">{s.example.from}</span></h3>
                <div className="space-y-3 rounded-xl border border-line bg-card px-6 py-5 text-lg leading-[1.65]">{s.example.lines.map((l, i) => <p key={l} className={cx(i === 0 && 'font-semibold')}>{l}</p>)}</div>
              </div>
            ) : (
              <ul className="border-t border-line">{[['Shorter opening paragraph', s.by, '14 Dec 2026, 11:20'], ['Added the yearly change rule', 'Suggested by an agent, accepted by ' + s.by, '2 Dec 2026, 09:05'], ['First version', s.by, '18 Sep 2026, 15:44']].map(([t, w, d]) => <li key={t} className="flex justify-between gap-4 border-b border-line py-3"><span><span className="block font-medium">{t}</span><span className="text-sm text-ink3">{w}</span></span><span className="num text-sm whitespace-nowrap text-ink3">{d}</span></li>)}</ul>
            )}
            <aside className="space-y-8">
              <section>
                <h3 className="text-sm text-ink3">Used in 30 days</h3>
                <p className="num mt-0.5 mb-3 text-3xl leading-7 font-semibold">{s.uses.toLocaleString('en')} times</p>
                <Spark label="Uses a day over the last 14 days" values={DAILY.map((d) => Math.round((d * s.uses) / 260))} />
                <div className="mt-1.5 flex justify-between text-xs text-ink3"><span>4 Dec</span><span>Today</span></div>
              </section>
              <section className="border-t border-line pt-4"><h3 className="text-sm text-ink3">Tests passed</h3><p className="mt-0.5 font-semibold">{s.pass}</p><p className="text-sm text-ink2">{s.note}</p></section>
              <section className="border-t border-line pt-4"><h3 className="mb-3 text-sm text-ink3">Used by</h3><ul className="space-y-3">{s.used.map((id) => <li key={id}><Link to={`/agents/${id}/overview`} className="hover:text-brandink"><AgentName id={id} size={24} /></Link></li>)}</ul></section>
              <section className="border-t border-line pt-4"><h3 className="mb-3 text-sm text-ink3">Needs</h3><ul className="space-y-3">{s.apps.map((k) => <li key={k} className="flex items-center gap-3"><AppTile code={APPS[k].code} hue={APPS[k].hue} size={24} />{APPS[k].name}</li>)}</ul></section>
              <section className="border-t border-line pt-4"><p className="flex items-center gap-2 text-ink2"><Person name={s.by} size={20} />{s.by}, {s.v}</p><p className="mt-3 flex items-start gap-2 text-sm text-ink3"><Lock size={14} className="mt-0.5 shrink-0" />A skill never adds to what an agent’s mandate allows.</p></section>
            </aside>
          </div>
        </div>}
      </section>
    </div>
  );
}

const SOURCES: { name: string; icon: LucideIcon; kind: string; hue: number; items: string; who: string; state: string; tone: Tone; updated: string }[] = [
  { name: 'Credit policies', icon: BookOpen, kind: 'Documents', hue: 292, items: '64 documents', who: 'SME Lending', state: 'Current', tone: 'allow', updated: '17 Dec 2026, 06:00' },
  { name: 'AML and sanctions rules', icon: BookOpen, kind: 'Documents', hue: 255, items: '118 documents', who: 'Financial Crime', state: 'Current', tone: 'allow', updated: '17 Dec 2026, 06:00' },
  { name: 'Customer and account model', icon: Table2, kind: 'Data model', hue: 215, items: '42 tables', who: 'Everyone, masked', state: 'Current', tone: 'allow', updated: '17 Dec 2026, 09:30' },
  { name: 'SME credit rules', icon: Scale, kind: 'Decision table', hue: 160, items: '14 rules', who: 'SME Lending', state: 'Current', tone: 'allow', updated: '1 Dec 2026, 12:10' },
  { name: 'Sector notes', icon: FileText, kind: 'Documents', hue: 75, items: '31 documents', who: 'SME Lending', state: '1 out of date', tone: 'ask', updated: '11 Nov 2026, 08:20' },
  { name: 'Banking terms', icon: BookOpen, kind: 'Glossary', hue: 25, items: '486 terms', who: 'Everyone', state: 'Current', tone: 'allow', updated: '9 Dec 2026, 14:02' },
];

const WIDE = [2, 3, 4, 6];
const HEAD = ['Source', 'Kind', 'Holds', 'Who can see it', 'State', 'Updated'], COLS = ['28%', '14%', '14%', '16%', '13%', '15%'];

export function KnowledgeScreen() {
  const [view, setView] = useState<'sources' | 'map'>('sources');
  const [asked, setAsked] = useState(false);
  const { state } = useScreenState();
  if (state === 'empty') return <KnowledgeEmpty />;
  if (state === 'error') return (
    <Page title="Knowledge" sub="What agents read before they answer. Each agent sees only what the person it works for may see.">
      <div className="py-6">
        <Problem icon={Lock} calm title="Your role cannot open knowledge sources" still={['Agents you work with still quote these sources in their answers', 'You can open any page they quote to you']}
          actions={asked ? <p className="flex items-center gap-2 font-medium"><Check size={16} className="text-allow" />Asked Nils Aker just now. You will hear in your inbox.</p> : <><Button variant="primary" onClick={() => setAsked(true)}>Ask for access</Button><Button>See what your role may do</Button></>}>
          <p>You are signed in as a credit officer. Nils Aker decides who may see and change sources.</p>
        </Problem>
      </div>
    </Page>
  );
  return (
    <Page title="Knowledge" sub="What agents read before they answer. Each agent sees only what the person it works for may see."
      actions={<><Segmented label="View" value={view} onChange={setView} options={[{ value: 'sources', label: 'Sources' }, { value: 'map', label: 'Map' }]} /><LinkButton to="/knowledge/new" variant="primary" icon={Plus}>Add source</LinkButton></>}>
      {state === 'loading' ? <Loading what="the last question" className="mb-8 rounded-xl bg-canvas p-5"><div className="flex h-11 items-center rounded-lg border border-line2 bg-surface px-4"><Bone w="38%" /></div><div className="mt-4 h-[86px] space-y-3 px-1 pt-1.5"><Bone w="56%" /><Bone w="24%" /><div className="flex gap-2 pt-2"><Bone w={210} h={24} /><Bone w={150} h={24} className="@max-[720px]/app:hidden" /></div></div></Loading> : <div className="mb-8 rounded-xl bg-canvas p-5">
        <div className="flex min-h-11 items-center gap-3 rounded-lg border border-line2 bg-surface px-4 py-2"><Search size={16} className="shrink-0 text-ink3" /><span className="text-lg">When does a single customer count as a concentration risk?</span></div>
        <div className="mt-4 px-1">
          <p className="max-w-[72ch] text-lg leading-6">When one buyer makes up more than <b className="font-semibold">30%</b> of revenue. Above that, the memo needs a written reason and a yearly review.</p>
          <div className="mt-3 flex flex-wrap gap-2">{['SME credit policy 2026, page 22', 'SME credit rules, rule 9'].map((x) => <span key={x} className="flex items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-sm text-brandink"><FileText size={14} />{x}</span>)}<span className="flex items-center gap-1.5 px-1 py-1 text-sm text-ink3"><Check size={14} className="text-allow" />What Credit Memo would answer</span></div>
        </div>
      </div>}
      {state === 'loading' ? <BoneTable what="knowledge sources" head={HEAD} cols={COLS} rows={6} lead="icon" wide={WIDE} /> : view === 'map' ? <KnowledgeMap /> : (
        <Table head={HEAD} cols={COLS} wide={WIDE}>
          {SOURCES.map((s) => <tr key={s.name} className="hover:bg-sunken"><td><span className="flex items-center gap-3 font-medium"><s.icon size={16} className="shrink-0 text-ink3" />{s.name}</span></td><td className="text-ink2">{s.kind}</td><td className="num text-ink2">{s.items}</td><td className="text-ink2">{s.who}</td><td><Badge tone={s.tone}>{s.state}</Badge></td><td className="num text-sm text-ink3">{s.updated}</td></tr>)}
        </Table>
      )}
    </Page>
  );
}

function KnowledgeMap() {
  const C = [[250, 130], [520, 100], [800, 150], [360, 300], [640, 320], [900, 330]];
  return (
    <svg viewBox="0 0 1090 430" className="w-full rounded-xl border border-line bg-card" role="img" aria-label="How the knowledge sources link to each other">
      {[[0, 3], [0, 4], [1, 2], [1, 3], [2, 5], [3, 4], [4, 5], [0, 1]].map(([a, b]) => <line key={`${a}${b}`} x1={C[a][0]} y1={C[a][1]} x2={C[b][0]} y2={C[b][1]} stroke="var(--line2)" />)}
      {SOURCES.map((s, i) => {
        const col = `oklch(var(--seal-l) var(--seal-c) ${s.hue})`;
        return (
          <g key={s.name}>
            {Array.from({ length: 26 }, (_, j) => { const t = j * 2.4, r = 20 + j * 1.9; return <circle key={j} cx={C[i][0] + Math.cos(t) * r} cy={C[i][1] + Math.sin(t) * r * 0.8} r="2.4" style={{ fill: col }} opacity="0.55" />; })}
            <circle cx={C[i][0]} cy={C[i][1]} r="12" style={{ fill: col }} stroke="var(--surface)" strokeWidth="3" />
            <text x={C[i][0]} y={C[i][1] + 72} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">{s.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
