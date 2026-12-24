import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Bot, Brain, CalendarClock, Check, Cpu, EyeOff, FileText, Hand, History, Lock, Mail, Plus, Search, ShieldCheck, Target, Trash2, Webhook, Wrench, Zap, type LucideIcon } from 'lucide-react';
import { APPROVED, sourceOf, toolById, type CatalogTool } from '../catalog';
import { APPS, agentById, type Mode, type Tool } from '../data';
import { ToolMark, ToolPicker } from './Catalog';
import { AgentName, AppTile, Badge, Button, cx, IconButton, MandateStrip, MoreLink, Panel, Person, Segmented, Toggle, useToggle } from './kit';
import { Seal } from './Seal';

/**
 * The agent map: what an agent is made of and what it can reach. What sits inside the card belongs to the agent.
 * Everything else is outside, and every line to it crosses the bank's guardrails. New agents are built on this
 * picture and live agents open on it, so it is learned once.
 */
export type Part = 'starts' | 'job' | 'memory' | 'model' | 'knowledge' | 'tools' | 'agents' | 'people';
export const PARTS: Part[] = ['starts', 'job', 'memory', 'model', 'knowledge', 'tools', 'agents', 'people'];

export interface Fact { text: string; from: string; at: string }
export interface Models { main: string; backup: string; small: string }
export interface Setup {
  name: string; hue: number; working?: boolean; live?: boolean;
  starts: { icon: LucideIcon; title: string; sub: string; on: boolean }[];
  job: string[];
  sources: { name: string; what: string; on: boolean }[];
  skills: string[];
  question: { ask: string; answer: string; from: string };
  memoryOf: string; facts: Fact[];
  tools: Tool[];
  agents: [string, string][];
  model: Models;
  people: { name: string; role: string; when: string }[];
}

export const mandateOf = (tools: Tool[]) => ({ alone: tools.filter((t) => t.mode === 'alone').length, ask: tools.filter((t) => t.mode === 'limit' || t.mode === 'ask').length, never: tools.filter((t) => t.mode === 'never').length });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function AgentMap({ setup, tools, part, onPart }: { setup: Setup; tools: Tool[]; part: Part; onPart: (p: Part) => void }) {
  const m = mandateOf(tools);
  const inside: [Part, LucideIcon, string, string][] = [
    ['starts', Zap, 'Starts when', setup.starts.find((s) => s.on)?.title ?? 'Someone asks'],
    ['job', Target, 'Its job', count(setup.job.length, 'instruction')],
    ['memory', Brain, 'Memory', setup.memoryOf],
  ];
  const outside: [Part, LucideIcon, string, string, string][] = [
    ['model', Cpu, 'Model', setup.model.main, 'LLM gateway'],
    ['knowledge', BookOpen, 'Knowledge', count(setup.sources.filter((s) => s.on).length, 'source'), 'Follows access rights'],
    ['tools', Wrench, 'Tools', `${m.alone} alone, ${m.ask} ask, ${m.never} never`, 'Tool gateway'],
    ['agents', Bot, 'Other agents', count(setup.agents.length, 'agent'), 'Same guardrails apply'],
    ['people', Hand, 'People', setup.people.map((p) => p.name).slice(0, 2).join(', '), 'When it must ask'],
  ];
  return (
    <div className="grid grid-cols-[minmax(0,228px)_72px_minmax(0,1fr)] @max-[720px]/app:grid-cols-1" role="group" aria-label={`How ${setup.name} is connected`}>
      <div className="flex flex-col rounded-2xl border border-line2 bg-card p-3">
        <div className="flex flex-1 flex-col items-center justify-center px-2 py-6 text-center">
          <Seal name={setup.name} hue={setup.hue} size={92} working={setup.working} />
          <p className="mt-3 text-lg leading-5 font-semibold">{setup.name}</p>
        </div>
        {inside.map(([id, Icon, name, value]) => (
          <button key={id} type="button" onClick={() => onPart(id)} aria-pressed={part === id} className={cx('flex items-start gap-3 rounded-xl px-3 py-3 text-left', part === id ? 'bg-brandwash' : 'hover:bg-sunken')}>
            <Icon size={16} className={cx('mt-0.5 shrink-0', part === id ? 'text-brandink' : 'text-ink3')} /><span className="min-w-0"><span className="block font-medium">{name}</span><span className="block text-sm leading-[18px] text-ink3">{value}</span></span>
          </button>
        ))}
      </div>

      <div className="relative @max-[720px]/app:hidden" aria-hidden="true">
        <span className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 rounded-full bg-allowwash" />
        <div className="relative grid h-full grid-rows-5 gap-3">
          {outside.map(([id]) => <span key={id} className="relative flex items-center justify-center"><span className={cx('absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2', id === 'people' ? 'auth-ask' : 'auth-alone')} /><span className="relative grid size-7 place-items-center rounded-full border-2 border-allow bg-card text-allow"><ShieldCheck size={14} /></span></span>)}
        </div>
      </div>
      <p className="hidden items-center gap-2 py-3 text-sm text-allow @max-[720px]/app:flex"><ShieldCheck size={16} />Every line below crosses your guardrails</p>

      <div className="grid grid-cols-1 grid-rows-5 gap-3">
        {outside.map(([id, Icon, name, value, via]) => (
          <button key={id} type="button" onClick={() => onPart(id)} aria-pressed={part === id} className={cx('flex min-h-[72px] items-center gap-3 rounded-xl border px-4 py-3 text-left', part === id ? 'border-brand bg-brandwash' : 'border-line bg-card hover:border-line2')}>
            <Icon size={20} className={cx('shrink-0', part === id ? 'text-brandink' : 'text-ink3')} />
            <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="font-medium">{name}</span><span className="truncate text-sm text-ink3">{via}</span></span><span className="block truncate text-ink2">{value}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}

const HEAD: Record<Part, [string, string]> = {
  starts: ['Starts when', 'Anything switched on here gives the agent a task by itself.'],
  job: ['Its job', 'Written the way you would brief a new colleague.'],
  memory: ['Memory', 'What it still knows after the task is done.'],
  model: ['Model', 'What it thinks with. The LLM gateway offers the models your bank approved.'],
  knowledge: ['Knowledge', 'What it reads before it answers. Every answer names its source.'],
  tools: ['Tools', 'What it may do, and how far it goes before it asks a person.'],
  agents: ['Other agents', 'Colleagues it can hand part of the work to.'],
  people: ['People', 'Who it asks. If nobody answers in time, the answer is no.'],
};

export function PartPanel({ setup, part, tools, setTools, setModel }: { setup: Setup; part: Part; tools: Tool[]; setTools: (t: Tool[]) => void; setModel: (m: Models) => void }) {
  const [title, sub] = HEAD[part];
  const body: Record<Part, ReactNode> = {
    starts: <Starts setup={setup} />, job: <Job setup={setup} />, memory: <Memory setup={setup} />, model: <Model model={setup.model} set={setModel} />,
    knowledge: <Knowledge setup={setup} />, tools: <Tools tools={tools} setTools={setTools} />, agents: <Agents setup={setup} />, people: <People setup={setup} />,
  };
  return (
    <section key={part} aria-label={title}>
      <h2 className="text-2xl leading-6 font-semibold">{title}</h2>
      <p className="mt-1 mb-4 text-ink3">{sub}</p>
      {body[part]}
    </section>
  );
}

function SwitchRow({ icon, title, sub, on, locked }: { icon?: ReactNode; title: string; sub: string; on: boolean; locked?: boolean }) {
  const t = useToggle(on);
  return <li className="flex items-center gap-3 border-b border-line py-3">{icon && <span className="shrink-0 text-ink3">{icon}</span>}<span className="min-w-0 flex-1"><span className="block font-medium">{title}</span><span className="block text-sm text-ink3">{sub}</span></span>{locked ? <span className="flex items-center gap-1.5 text-sm text-ink3"><Lock size={14} />Always on</span> : <Toggle {...t} label={title} />}</li>;
}

function Starts({ setup }: { setup: Setup }) {
  return <><ul className="border-t border-line">{setup.starts.map((s) => <SwitchRow key={s.title} icon={<s.icon size={16} />} title={s.title} sub={s.sub} on={s.on} />)}</ul><Button size="sm" icon={Plus} className="mt-4">Add a start</Button></>;
}

function Job({ setup }: { setup: Setup }) {
  return (
    <>
      <Panel className="px-4 py-1">
        <ol>{setup.job.map((x, i) => <li key={x} className={cx('flex gap-3 py-3 leading-[1.55]', i > 0 && 'border-t border-line')}><span className="num w-4 shrink-0 text-right text-ink3">{i + 1}</span><span contentEditable suppressContentEditableWarning className="min-w-0 flex-1 rounded outline-offset-4">{x}</span></li>)}</ol>
      </Panel>
      <h3 className="mt-6 mb-2 font-semibold">Skills it follows</h3>
      <div className="flex flex-wrap gap-1.5">{setup.skills.map((s) => <Badge key={s}>{s}</Badge>)}<Button size="sm" variant="ghost" icon={Plus} className="-my-0.5">Add</Button></div>
    </>
  );
}

function Memory({ setup }: { setup: Setup }) {
  const [facts, setFacts] = useState(setup.facts);
  const customer = useToggle(true);
  return (
    <>
      <ul className="border-t border-line">
        <SwitchRow icon={<FileText size={16} />} title="This task" sub="Everything it reads and does. Cleared when the task is closed." on locked />
        <li className="flex items-center gap-3 border-b border-line py-3"><History size={16} className="shrink-0 text-ink3" /><span className="min-w-0 flex-1"><span className="block font-medium">This customer</span><span className="block text-sm text-ink3">Useful facts, for the next task. Kept 12 months.</span></span><Toggle {...customer} label="Remember this customer" /></li>
        <li className="flex items-center gap-3 border-b border-line py-3"><Brain size={16} className="shrink-0 text-ink3" /><span className="min-w-0 flex-1"><span className="block font-medium">What it learns</span><span className="block text-sm text-ink3">Better ways to do the job. A person accepts each one.</span></span>{setup.live && <MoreLink to="/agents/credit-memo/improve">3 waiting</MoreLink>}</li>
      </ul>
      {customer.on ? (
        <>
          <h3 className="mt-6 mb-1 font-semibold">{setup.live ? 'What it remembers about Fjordline Seafood' : 'What it would remember, from a test'}</h3>
          <ul className="border-t border-line">
            {facts.map((f) => <li key={f.text} className="group flex items-start gap-3 border-b border-line py-3"><span className="min-w-0 flex-1"><span className="block">{f.text}</span><span className="num block text-sm text-ink3">{f.from}, {f.at}</span></span><button type="button" aria-label={`Forget: ${f.text}`} title="Forget" onClick={() => setFacts(facts.filter((x) => x !== f))} className="grid size-7 shrink-0 place-items-center rounded-lg text-ink3 hover:bg-neverwash hover:text-never"><Trash2 size={14} /></button></li>)}
            {!facts.length && <li className="border-b border-line py-4 text-ink3">Nothing. It starts fresh with this customer.</li>}
          </ul>
        </>
      ) : <p className="mt-5 text-ink2">It starts fresh with every customer. People have to tell it things again.</p>}
      <p className="mt-4 flex gap-2 text-sm text-ink3"><EyeOff size={16} className="mt-px shrink-0" />Never remembered: personal numbers, card numbers, health, or anything about another customer.</p>
    </>
  );
}

/** The bank's choice for a kind of work, unless someone picks one model for this agent. */
const BANKS: Models = { main: 'Claude Opus 5.6', backup: 'Claude Sonnet 5.6', small: 'Claude Haiku 5.5' };
function Model({ model, set }: { model: Models; set: (m: Models) => void }) {
  const rows: [string, string, keyof Models][] = [['Decisions', 'Weighs evidence and writes the answer', 'main'], ['Simple steps', 'Sorts, extracts and checks format', 'small'], ['If the first is down', 'Takes over in the middle of a task', 'backup']];
  return (
    <>
      <ul className="border-t border-line">{rows.map(([t, s, k]) => <li key={t} className="border-b border-line py-3"><label className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="min-w-0 flex-1 basis-40"><span className="block font-medium">{t}</span><span className="block text-sm text-ink3">{s}</span></span><select value={model[k]} onChange={(e) => set({ ...model, [k]: e.target.value })} className="h-9 w-[252px] rounded-lg border border-line2 bg-surface px-3 outline-none focus:border-brand">{APPROVED.map((x) => <option key={x} value={x}>{x}{x === BANKS[k] ? ', bank’s choice' : ''}</option>)}</select></label></li>)}</ul>
      {model.main === model.backup && <p role="status" className="mt-3 text-sm font-medium text-ask">The backup is the same model, so nothing takes over when it is down.</p>}
      <ul className="mt-5 space-y-2 text-ink2">{['Runs in the EU', 'Personal numbers are hidden before the model sees them', 'Up to 150M tokens a month, then it finishes the task and waits'].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-allow" />{x}</li>)}</ul>
      <div className="mt-5"><MoreLink to="/llm-gateway/models">See every model, or ask for another</MoreLink></div>
    </>
  );
}

function Knowledge({ setup }: { setup: Setup }) {
  const [asked, setAsked] = useState(true);
  return (
    <>
      <ul className="border-t border-line">{setup.sources.map((s) => <SwitchRow key={s.name} icon={<BookOpen size={16} />} title={s.name} sub={s.what} on={s.on} />)}</ul>
      <Link to="/knowledge/new" className="mt-4 inline-flex h-7 items-center gap-1.5 rounded-lg border border-line2 bg-surface px-3 text-sm font-medium hover:bg-sunken"><Plus size={14} />Connect a new source</Link>
      <h3 className="mt-8 mb-2 font-semibold">Try a question</h3>
      <label className="flex h-10 items-center gap-3 rounded-lg border border-line2 bg-surface px-3 focus-within:border-brand"><Search size={16} className="shrink-0 text-ink3" /><input defaultValue={setup.question.ask} onChange={() => setAsked(false)} onKeyDown={(e) => e.key === 'Enter' && setAsked(true)} aria-label="Question" className="w-full min-w-0 bg-transparent outline-none" /></label>
      {asked ? <div className="mt-3 rounded-xl bg-canvas px-4 py-3"><p>{setup.question.answer}</p><p className="mt-1.5 flex items-center gap-1.5 text-sm text-brandink"><FileText size={14} />{setup.question.from}</p></div> : <p className="mt-3 text-sm text-ink3">Press Enter to ask.</p>}
      <p className="mt-4 text-sm text-ink3">If no source has the answer, it says so and asks a person.</p>
    </>
  );
}

/** A tool from the list, with a careful start: reading alone, changing asks first, money never. */
export const asTool = (x: CatalogTool): Tool => ({ id: `cat-${x.id}`, cat: x.id, name: x.name, plain: x.does, effect: x.effect, app: x.app ?? '', mode: x.effect === 'Reads' ? 'alone' : x.effect === 'Changes data' ? 'ask' : 'never', approver: 'Team lead' });

const MODES: { value: Mode; label: string }[] = [{ value: 'alone', label: 'Alone' }, { value: 'limit', label: 'Up to' }, { value: 'ask', label: 'Asks' }, { value: 'never', label: 'Never' }];
const CEILING = 250000;
function Tools({ tools, setTools }: { tools: Tool[]; setTools: (t: Tool[]) => void }) {
  const [picking, setPicking] = useState(useSearchParams()[0].has('pick'));
  const add = (x: CatalogTool) => setTools([...tools, asTool(x)]);
  const from = (t: Tool) => (t.app ? APPS[t.app].name : sourceOf(toolById(t.cat)!));
  const set = (id: string, patch: Partial<Tool>) => setTools(tools.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const order: Tool['effect'][] = ['Moves money', 'Changes data', 'Reads'];
  return (
    <>
      <MandateStrip mandate={mandateOf(tools)} legend height={10} />
      <ul className="mt-4 border-t border-line">
        {[...tools].sort((a, b) => order.indexOf(a.effect) - order.indexOf(b.effect)).map((t) => {
          const over = t.mode === 'limit' && Number((t.limit ?? '').replace(/\D/g, '')) > CEILING;
          return (
            <li key={t.id} className="border-b border-line py-3">
              <div className="flex items-center gap-3">
                {t.app ? <AppTile code={APPS[t.app].code} hue={APPS[t.app].hue} size={28} /> : <ToolMark tool={toolById(t.cat)!} size={28} />}
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.name}</span><span className="block truncate text-sm text-ink3">{t.app ? (t.effect === 'Reads' ? `Reads from ${from(t)}` : `${t.effect} in ${from(t)}`) : `${from(t)}. ${t.plain}`}</span></span>
                <IconButton icon={Trash2} label={`Remove: ${t.name}`} onClick={() => setTools(tools.filter((x) => x !== t))} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 pl-10">
                <Segmented size="sm" label={`${t.name}: how far it may go`} value={t.mode} onChange={(mode) => set(t.id, { mode, limit: mode === 'limit' ? t.limit ?? '10,000' : t.limit })} options={t.effect === 'Reads' ? MODES.filter((x) => x.value !== 'limit') : MODES} />
                {t.mode === 'limit' && <label className="num flex h-8 w-[112px] items-center gap-1 rounded-lg border border-line2 bg-surface px-3 focus-within:border-brand"><span className="text-ink3">€</span><input value={t.limit ?? ''} onChange={(e) => set(t.id, { limit: e.target.value })} aria-label={`Limit for ${t.name}`} className="w-full min-w-0 bg-transparent font-medium outline-none" /></label>}
              </div>
              {over && <p role="alert" className="mt-2 pl-10 text-sm text-never">The tool gateway stops every agent at €250,000. Above that it will ask, whatever you set here.</p>}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3"><Button size="sm" icon={Plus} onClick={() => setPicking(true)}>Add a tool</Button><span className="text-sm text-ink3">Web, KYC, credit, messages and more. Tools that move money start at Never.</span></div>
      {picking && <ToolPicker title="Add a tool" has={tools.flatMap((t) => t.cat ?? [])} onPick={add} onClose={() => setPicking(false)} />}
    </>
  );
}

function Agents({ setup }: { setup: Setup }) {
  return (
    <>
      <ul className="border-t border-line">{setup.agents.map(([id, w]) => <li key={id} className="flex items-center justify-between gap-4 border-b border-line py-3"><AgentName id={id} size={32} sub={w} /><span className="w-24 shrink-0"><MandateStrip mandate={agentById(id).mandate} /></span></li>)}</ul>
      <p className="mt-4 text-ink2">Handing work over never gives more power. The called agent keeps its own mandate, and the stricter of the two applies.</p>
      <Button size="sm" icon={Plus} className="mt-4">Add an agent</Button>
    </>
  );
}

function People({ setup }: { setup: Setup }) {
  return (
    <>
      <ul className="border-t border-line">{setup.people.map((p) => <li key={p.name} className="flex items-center gap-3 border-b border-line py-3"><Person name={p.name} size={32} /><span className="min-w-0 flex-1"><span className="block font-medium">{p.name}</span><span className="block text-sm text-ink3">{p.role}</span></span><span className="max-w-[46%] text-right text-sm text-ink2">{p.when}</span></li>)}</ul>
      <dl className="mt-5 space-y-2">{[['They see', 'The exact values, and may change them first'], ['They have', '15 minutes for a payment, until the due time for the rest'], ['No answer', 'Refused, and the owner is told']].map(([k, v]) => <div key={k} className="grid grid-cols-[84px_1fr]"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}</dl>
    </>
  );
}

/* ── The two agents drawn in full ── */

export const NEW_TOOLS: Tool[] = [
  { id: 'n1', name: 'Renew an overdraft limit', plain: 'Same or lower amount, 12 months', effect: 'Changes data', app: 'core', mode: 'limit', limit: '100,000', approver: 'Credit officer' },
  { id: 'n2', cat: 'mail', name: 'Email the customer', plain: 'From the relationship mailbox', effect: 'Changes data', app: 'mail', mode: 'ask', approver: 'Relationship manager' },
  { id: 'n3', cat: 'turnover', name: 'Read account turnover', plain: 'Last 24 months', effect: 'Reads', app: 'core', mode: 'alone' },
  { id: 'n4', cat: 'credit-score', name: 'Look up credit score', plain: 'Soft footprint only', effect: 'Reads', app: 'bureau', mode: 'alone' },
  { id: 'n5', name: 'Pay money out', plain: 'Credits an account', effect: 'Moves money', app: 'core', mode: 'never' },
];

export const NEW_SETUP: Setup = {
  name: 'Limit Renewal', hue: 185,
  starts: [
    { icon: CalendarClock, title: 'A limit runs out in 30 days', sub: 'Checked every weekday at 06:00', on: true },
    { icon: Mail, title: 'Someone asks in AuraCrew', sub: 'SME Lending, 24 people', on: true },
    { icon: Webhook, title: 'Another system calls it', sub: 'Needs a key from the gateway', on: false },
  ],
  job: ['Review each overdraft limit a month before it runs out.', 'Compare turnover, arrears and credit score with last year.', 'Renew at the same amount when all three hold up. Never raise a limit.', 'When one of them is worse, stop and explain it to a credit officer in five lines.'],
  sources: [{ name: 'SME credit policy 2026', what: '64 documents, read at 06:00 today', on: true }, { name: 'SME credit rules', what: 'Decision table, 14 rules', on: true }, { name: 'Sector notes', what: '31 documents, 1 out of date', on: false }],
  skills: ['Spread financials', 'Explain a credit decision'],
  question: { ask: 'When may a limit be renewed without an officer?', answer: 'Up to €100,000, when turnover fell by less than 20% and there were no arrears in 12 months.', from: 'SME credit policy 2026, page 31' },
  memoryOf: 'Task and customer',
  facts: [{ text: 'Turnover drops every January and February', from: 'Solvik Camping, test 14', at: '17 Dec 2026' }, { text: 'Prefers to be contacted by email', from: 'Solvik Camping, test 14', at: '17 Dec 2026' }],
  tools: NEW_TOOLS,
  agents: [['document-reader', 'Reads new accounts when they arrive'], ['screening', 'Always, before a renewal']],
  model: { main: 'Claude Opus 5.6', backup: 'Claude Sonnet 5.6', small: 'Claude Haiku 5.5' },
  people: [{ name: 'Elin Strand', role: 'Credit officer', when: 'Renewals above €100,000' }, { name: 'Jonas Feld', role: 'Relationship manager', when: 'Every email to a customer' }],
};

export const memoSetup = (tools: Tool[]): Setup => ({
  name: 'Credit Memo', hue: 292, live: true,
  starts: [
    { icon: Webhook, title: 'An SME application arrives', sub: 'From the business portal', on: true },
    { icon: CalendarClock, title: 'Every weekday at 06:30', sub: 'Picks up files that were missing documents', on: true },
    { icon: Mail, title: 'Someone emails it', sub: 'credit-memo@nordhaven.example, relationship managers only', on: false },
  ],
  job: ['Prepare credit files for small and medium businesses. A credit officer decides; make their decision quick and safe.', 'Ask Document Reader, Registry Lookup and Sanctions Screening to work side by side. Stop at once if screening finds a match.', 'Test the numbers against the SME credit policy. When a test fails, say so in the first paragraph.', 'Link every figure to the page it came from. If there is no source, leave the figure out.'],
  sources: [{ name: 'SME credit policy 2026', what: '64 documents, read at 06:00 today', on: true }, { name: 'SME credit rules', what: 'Decision table, 14 rules', on: true }, { name: 'Sector notes', what: '31 documents, 1 out of date', on: true }],
  skills: ['Write a credit memo', 'Spread financials'],
  question: { ask: 'When does a single customer count as a concentration risk?', answer: 'When one buyer makes up more than 30% of revenue. Above that, the memo needs a written reason and a yearly review.', from: 'SME credit policy 2026, page 22' },
  memoryOf: 'Task and customer',
  facts: [{ text: 'Freezes stock before spring, so cash is lowest in February', from: 'Interview notes', at: '17 Dec 2026' }, { text: 'One buyer takes 38% of volume, on a contract to 2029', from: 'Accounts 2025, page 14', at: '17 Dec 2026' }, { text: 'Sends accounts as scans. Ask for the PDF export instead', from: 'Corrected by Jonas Feld', at: '3 Mar 2026' }],
  tools,
  agents: [['document-reader', 'Accounts, contracts and IDs'], ['registry-lookup', 'Owners, directors, filings'], ['screening', 'Always, before any recommendation']],
  model: { main: 'Claude Opus 5.6', backup: 'Claude Sonnet 5.6', small: 'Claude Haiku 5.5' },
  people: [{ name: 'Elin Strand', role: 'Credit officer, up to €750,000', when: 'Offers above €250,000, and signatures' }, { name: 'Jonas Feld', role: 'Relationship manager', when: 'Every email to a customer' }],
});
