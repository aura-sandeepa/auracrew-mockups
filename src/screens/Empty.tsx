/** Empty states. All but the inbox show day one: the bank has signed up and nothing is set up yet. */
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, FileText, PenLine, Plus, Scale, Table2, Upload, type LucideIcon } from 'lucide-react';
import { APPS, TEMPLATES } from '../data';
import { AppTile, Badge, Button, cx, LinkButton, MoreLink, Page, Section } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Empty } from '../ui/states';

/** Ways in, when there is more than one good first step. */
function Ways({ title, items }: { title: string; items: { icon: ReactNode; name: string; text: string; to: string }[] }) {
  return (
    <Section title={title}>
      <ul className={cx('grid gap-x-8 @max-[900px]/app:grid-cols-1', items.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
        {items.map((i) => (
          <li key={i.name}><Link to={i.to} className="group flex h-full items-start gap-4 border-t border-line py-4">
            {i.icon}
            <span className="min-w-0 flex-1"><span className="block font-medium group-hover:text-brandink">{i.name}</span><span className="block text-sm text-ink3">{i.text}</span></span>
            <ArrowRight size={16} className="mt-0.5 shrink-0 text-ink3 group-hover:text-brandink" />
          </Link></li>
        ))}
      </ul>
    </Section>
  );
}
const Mark = ({ icon: Icon }: { icon: LucideIcon }) => <Icon size={20} className="mt-0.5 shrink-0 text-ink3" />;
const line = { stroke: 'var(--line2)', fill: 'none', strokeWidth: 1.5, strokeDasharray: '5 4' } as const;
const quiet = { fill: 'var(--ink3)', fontSize: 13 } as const;

const STEPS = [
  { title: 'Connect a system', text: 'Core banking, a case archive or a register. Agents can read from it; changes stay off.', to: '/connections?state=empty', go: 'Connect a system' },
  { title: 'Create an agent', text: 'Describe a job in plain words. Aura drafts the agent and its tests.', to: '/agents?state=empty', go: 'Create an agent' },
  { title: 'Decide what it may do alone', text: 'You choose the limit. Everything above it comes to a person in the inbox.', to: '/agents/credit-memo/mandate', go: 'See an example' },
];

export function HomeEmpty() {
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1120px] px-8 pt-10 pb-14 @max-[720px]/app:px-4 @max-[720px]/app:pt-6">
        <h1 className="text-title font-semibold text-balance @max-[720px]/app:text-3xl @max-[720px]/app:leading-tight">Three steps before your crew can work</h1>
        <div className="mt-6 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 @max-[900px]/app:grid-cols-1 @max-[900px]/app:gap-8">
          <ol className="overflow-hidden rounded-2xl border border-line2 bg-card">
            {STEPS.map((s, i) => (
              <li key={s.title} className={cx('flex gap-4 px-6 py-5 @max-[720px]/app:px-4', i > 0 && 'border-t border-line')}>
                <span className={cx('num grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold', i === 0 ? 'bg-brand text-white' : 'border border-dashed border-line2 text-ink3')}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg leading-7 font-semibold">{s.title}</h2>
                  <p className="max-w-[48ch] text-ink2">{s.text}</p>
                  <div className="mt-3">{i === 0 ? <LinkButton to={s.to} variant="primary">{s.go}</LinkButton> : <MoreLink to={s.to}>{s.go}</MoreLink>}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="space-y-8">
            <Section title="Usually done by someone in IT">
              <p className="text-ink2">Connecting a system needs its address and a service account. If that is not you, send this step on. You will hear when it is done.</p>
              <div className="mt-3"><Button>Invite a colleague</Button></div>
            </Section>
            <Section title="Until you finish">
              <ul className="space-y-1.5 text-ink2">{['Nothing runs and no tokens are used', 'No customer data is read', 'You can change or undo every step'].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-allow" />{x}</li>)}</ul>
            </Section>
          </div>
        </div>
        <section className="mt-10 rounded-2xl border border-dashed border-line2 px-5 pt-4 pb-5">
          <h2 className="text-lg font-semibold">What your agents may do</h2>
          <div className="mt-4 h-[18px] rounded-[2px] border border-dashed border-line2" />
          <p className="mt-3 text-ink3">This bar fills in as you give agents tools: what they do alone, what they ask about, and what they never do.</p>
        </section>
      </div>
    </div>
  );
}

/** Not day one: this is the inbox on a good afternoon. */
const DECIDED: [agent: string, hue: number, what: string, how: string, at: string][] = [
  ['AML Triage', 255, 'Close alert 7740-118 as explained', 'You approved', '09:20'],
  ['KYC Refresh', 160, 'Accept an older passport copy, Solvik Camping', 'You declined', '08:45'],
  ['Credit Memo', 292, 'Email Tindra Dental for a missing page', 'Jonas Feld approved', 'Yesterday, 14:02'],
];
export function InboxEmpty() {
  return (
    <div className="mx-auto max-w-[760px] px-8 pt-6 pb-8 @max-[720px]/app:px-4">
      <h2 className="text-title font-semibold">Nothing needs you</h2>
      <p className="mt-1.5 max-w-[56ch] text-lg leading-6 text-ink2">Six agents are working within what they may do alone. When one reaches a limit, it stops and asks here.</p>
      <div className="mt-5 flex flex-wrap gap-2"><LinkButton to="/tasks">See what they are doing</LinkButton><Button variant="ghost">Choose how you are told</Button></div>
      <Section title="Decided recently" className="mt-10" action={<MoreLink to="/audit">Audit trail</MoreLink>}>
        <ul className="border-t border-line">
          {DECIDED.map(([a, hue, what, how, at]) => (
            <li key={what} className="flex items-center gap-3 border-b border-line py-3">
              <Seal name={a} hue={hue} size={30} />
              <span className="min-w-0 flex-1"><span className="block font-medium text-pretty">{what}</span><span className="block text-sm text-ink3">{a}</span></span>
              <span className="shrink-0 text-right"><Badge tone={how.endsWith('approved') ? 'allow' : 'neutral'}>{how}</Badge><span className="num mt-0.5 block text-sm text-ink3">{at}</span></span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

export function TasksEmpty() {
  const bars: [number, number, number][] = [[0, 90, 0], [96, 190, 1], [96, 130, 2], [292, 128, 0]];
  return (
    <Page title="Tasks" sub="Every piece of work the crew has taken on, whoever or whatever started it.">
      <Empty title="No agent has worked on anything yet"
        actions={<><LinkButton to="/home" variant="primary">Give the first task</LinkButton><LinkButton to="/tasks/fjordline">See an example task</LinkButton></>}
        ghost={
          <svg viewBox="0 0 470 210" className="w-full">
            {[0, 1, 2].map((r) => <g key={r}><circle cx="16" cy={36 + r * 62} r="13" {...line} /><line x1="42" x2="462" y1={67 + r * 62} y2={67 + r * 62} stroke="var(--line)" /></g>)}
            {bars.map(([x, w, r], i) => <rect key={i} x={42 + x} y={20 + r * 62} width={w} height="32" rx="6" {...line} />)}
            <rect x="350" y="20" width="14" height="32" rx="3" style={{ fill: 'var(--askwash)', stroke: 'var(--ask)', strokeDasharray: '5 4' }} transform="translate(100 0)" />
          </svg>
        }
        below={<Ways title="Three things can start a task" items={[
          { icon: <Mark icon={PenLine} />, name: 'You ask', text: 'Write what you need on Home. Aura picks the agents and shows the plan first.', to: '/home' },
          { icon: <Mark icon={FileText} />, name: 'Something happens', text: 'A file arrives, an alert fires or a date comes round. You set this on the agent.', to: '/agents/credit-memo/overview' },
          { icon: <Mark icon={Scale} />, name: 'A SmartFlow gets there', text: 'The same steps in the same order every time, with agents doing some of them.', to: '/smartflows?state=empty' },
        ]} />}>
        <p>Each task keeps its steps, sources and approvals in one place, so you can see how the crew reached its answer.</p>
      </Empty>
    </Page>
  );
}

export function AgentsEmpty() {
  return (
    <Page title="Agents" sub="The bar on each card shows its mandate: what it does alone, what it asks about, and what it never does.">
      <Empty title="Create your first agent"
        actions={<LinkButton to="/agents/new/describe" variant="primary" icon={Plus}>New agent</LinkButton>}
        ghost={<div className="flex items-center justify-center gap-8 @max-[520px]/app:[zoom:0.62]"><Seal ghost name="Credit Memo" size={92} /><Seal ghost name="First agent" size={184} /><Seal ghost name="KYC Refresh" size={92} /></div>}
        below={<Ways title="Or start from a job banks already give agents" items={TEMPLATES.map((t) => ({ icon: <Seal name={t.name} hue={t.hue} size={36} />, name: t.name, text: t.goal, to: `/agents/new/describe?job=${encodeURIComponent(t.name)}` }))} />}>
        <p>Describe one job in plain words. Aura drafts the agent, what it may do alone and the tests it must pass.</p>
        <p className="mt-3">It starts as a draft. A second person reviews it before it goes live.</p>
      </Empty>
    </Page>
  );
}

export function SmartFlowsEmpty() {
  const nodes: [number, number, string][] = [[158, 4, 'Something arrives'], [158, 74, 'An agent works'], [158, 144, 'A rule decides'], [8, 214, 'A person signs'], [308, 214, 'It is done']];
  return (
    <Page title="SmartFlows" sub="Fixed routes for work that has to happen the same way every time. Agents do the thinking, rules and people make the decisions.">
      <Empty title="Draw the first route"
        actions={<><LinkButton to="/smartflows/new/describe" variant="primary" icon={Plus}>New SmartFlow</LinkButton><LinkButton to="/smartflows/sme-credit?run=1">Watch an example run</LinkButton></>}
        ghost={
          <svg viewBox="0 0 470 262" className="mx-auto w-full max-w-[480px]">
            <path d="M235 48V74M235 118V144M200 188C200 204 86 196 86 214M270 188C270 204 386 196 386 214M164 236H308" {...line} />
            {nodes.map(([x, y, t]) => <g key={t}><rect x={x} y={y} width="154" height="44" rx="10" {...line} style={{ fill: 'var(--card)' }} /><text x={x + 77} y={y + 27} textAnchor="middle" style={quiet}>{t}</text></g>)}
          </svg>
        }>
        <p>Use a SmartFlow when the order matters: screening must pass before anyone makes an offer, and an officer must sign above a limit.</p>
        <p className="mt-3">For a one-off question, just ask an agent. <Link to="/new" className="font-medium text-brandink hover:underline">Agent or SmartFlow?</Link></p>
      </Empty>
    </Page>
  );
}

export function SkillsEmpty() {
  const ways: [LucideIcon, string, string][] = [
    [Upload, 'From a procedure', 'Upload the document your team follows today. Aura turns it into steps.'],
    [Check, 'From good examples', 'Pick five memos or replies you are proud of. Aura writes down what they share.'],
    [PenLine, 'From an empty page', 'Write the steps yourself.'],
  ];
  return (
    <Page title="Skills" sub="How your best people do a job, written once for every agent.">
      <Empty title="Write down how a job is done well"
        actions={<Button variant="primary" icon={Plus}>New skill</Button>}
        ghost={
          <div className="mx-auto max-w-[440px] rounded-xl border border-dashed border-line2 px-8 py-6">
            <p className="text-sm">For example</p><p className="mt-0.5 text-xl font-medium text-ink2">Write a credit memo</p>
            <ol className="mt-3">{['Open with the recommendation and the amount', 'Show each policy test with its limit', 'Link every figure to a page'].map((x, i) => <li key={x} className="flex gap-3 border-t border-dashed border-line2 py-3"><span className="num">{i + 1}</span>{x}</li>)}</ol>
          </div>
        }
        below={
          <Section title="Three ways to begin"><ul className="grid grid-cols-3 gap-x-8 @max-[900px]/app:grid-cols-1">{ways.map(([I, n, t]) => <li key={n}><button type="button" className="group flex h-full w-full items-start gap-4 border-t border-line py-4 text-left"><Mark icon={I} /><span className="flex-1"><span className="block font-medium group-hover:text-brandink">{n}</span><span className="block text-sm text-ink3">{t}</span></span></button></li>)}</ul></Section>
        }>
        <p>A skill is a short set of steps. Every agent that needs it follows the same ones, and you change them in one place.</p>
        <p className="mt-3">Skills never add to what an agent may do.</p>
      </Empty>
    </Page>
  );
}

export function KnowledgeEmpty() {
  const kinds: [LucideIcon, string, string][] = [[BookOpen, 'Documents', 'Policies, manuals, product terms'], [Scale, 'Decision tables', 'Rules with a clear yes or no'], [Table2, 'Data models', 'What your tables and columns mean']];
  return (
    <Page title="Knowledge" sub="What agents read before they answer. Each agent sees only what the person it works for may see.">
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-line2 bg-card px-6 py-12 text-center">
        <Upload size={28} className="text-ink3" />
        <h2 className="mt-4 text-title font-semibold text-balance">Give agents your policies to read</h2>
        <p className="mt-2 max-w-[52ch] text-lg leading-6 text-ink2">Drop files here, up to 200 at a time. Until there is a source to quote, agents say they do not know and ask a person.</p>
        <Button variant="primary" className="mt-5">Choose files</Button>
        <ul className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-4 text-left @max-[720px]/app:flex-col">{kinds.map(([I, n, t]) => <li key={n} className="flex items-start gap-3"><Mark icon={I} /><span><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{t}</span></span></li>)}</ul>
      </div>
      <Section title="Or leave them where they are" className="mt-10">
        <p className="-mt-1.5 mb-3 text-ink3">Agents read from these directly and follow the access rights already set there.</p>
        <ul className="grid grid-cols-3 gap-x-10 @max-[900px]/app:grid-cols-1">{['docs', 'warehouse', 'salesforce'].map((k) => <App key={k} id={k} />)}</ul>
      </Section>
    </Page>
  );
}

function App({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  const a = APPS[id];
  return (
    <li className="flex items-center gap-3 border-t border-line py-3"><AppTile code={a.code} hue={a.hue} size={32} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.name}</span><span className="block truncate text-sm text-ink3">{a.kind}</span></span>
      {on ? <span className="flex items-center gap-1.5 text-sm text-ink2"><Check size={14} className="text-allow" />Connected</span> : <Button size="sm" onClick={() => setOn(true)}>Connect</Button>}</li>
  );
}

export function ConnectionsEmpty() {
  const core = APPS.core;
  const groups: [string, string[]][] = [['Customers and documents', ['salesforce', 'docs', 'mail']], ['Checks and registers', ['companies', 'comply', 'bureau']], ['Signing and payments', ['scrive', 'signicat', 'banking']]];
  return (
    <Page title="Connections" sub="The systems agents and SmartFlows can reach. Each one comes with tools, and every tool starts switched off for changes.">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5 rounded-2xl border border-line2 bg-card px-8 py-8 @max-[720px]/app:px-5">
        <AppTile code={core.code} hue={core.hue} size={64} />
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="text-title font-semibold">Start with core banking</h2>
          <p className="mt-1.5 max-w-[60ch] text-lg leading-6 text-ink2">Most agents need accounts and customers before anything else. You need the address of its API and a service account.</p>
          <p className="mt-2 flex items-start gap-2 text-ink3"><Check size={16} className="mt-0.5 shrink-0 text-allow" />Agents can only read until you switch on each change yourself.</p>
        </div>
        <div className="flex flex-wrap gap-2"><LinkButton to="/connections/core" variant="primary">Connect core banking</LinkButton><Button>Ask a colleague</Button></div>
      </div>
      <Section title="Or something smaller to try it out" className="mt-10">
        <div className="grid grid-cols-3 gap-x-10 gap-y-8 @max-[900px]/app:grid-cols-1">{groups.map(([g, ids]) => <div key={g}><h3 className="mb-2 text-sm text-ink3">{g}</h3><ul>{ids.map((k) => <App key={k} id={k} />)}</ul></div>)}</div>
      </Section>
      <p className="mt-8 border-t border-line pt-4 text-ink2">Not here? <button type="button" className="font-medium text-brandink hover:underline">Add any API or MCP server</button></p>
    </Page>
  );
}

export function ArtifactsEmpty() {
  return (
    <Page title="Artifacts" sub="Pages, documents and sheets the crew has made. Live pages refresh from your systems each time someone opens them.">
      <Empty title="Ask for something you can open and share"
        actions={<LinkButton to="/home" variant="primary">Ask the crew</LinkButton>}
        ghost={
          <svg viewBox="0 0 470 230" className="w-full">
            <g><rect x="2" y="30" width="250" height="180" rx="12" {...line} style={{ fill: 'var(--card)' }} /><line x1="24" x2="150" y1="58" y2="58" {...line} />{[150, 104, 62, 86].map((w, i) => <rect key={i} x="24" y={82 + i * 28} width={w} height="14" rx="3" {...line} />)}</g>
            <g><rect x="278" y="6" width="188" height="100" rx="12" {...line} /><path d="M298 32H400M298 52H446M298 68H446M298 84H372" {...line} /></g>
            <g><rect x="278" y="128" width="188" height="96" rx="12" {...line} /><path d="M278 158H466M278 190H466M340 128V224M404 128V224" {...line} /></g>
          </svg>
        }
        below={<Ways title="Good first requests" items={[
          { icon: <Mark icon={Table2} />, name: 'A live page', text: '“Show our open credit applications by stage, and who is waiting.”', to: '/home' },
          { icon: <Mark icon={FileText} />, name: 'A document', text: '“Write the board pack on open AML cases in our template.”', to: '/home' },
          { icon: <Mark icon={Scale} />, name: 'A spreadsheet', text: '“Test every borrower’s covenants against last quarter’s accounts.”', to: '/home' },
        ]} />}>
        <p>When a task ends in a page, a document or a sheet, it is kept here with its sources and versions.</p>
        <p className="mt-3">People see only the figures they have access to.</p>
      </Empty>
    </Page>
  );
}
