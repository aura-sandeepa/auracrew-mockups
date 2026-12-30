import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUp, BookOpen, Bot, Brain, Check, Cpu, GitBranch, Hand, Lightbulb, MessageSquare, RefreshCw, ShieldCheck, Target, Users, Wrench, X, Zap } from 'lucide-react';
import { DRAFT_TOOLS, guessTools, toolById, useCatalog } from '../catalog';
import { agentById, APPS, TEMPLATES, type Mode, type Tool } from '../data';
import { ToolMark } from '../ui/Catalog';
import { asTool, mandateOf, NEW_SETUP, NEW_TOOLS, PARTS, PartPanel, type Models, type Part, type Setup } from '../ui/AgentMap';
import { AppTile, Badge, Button, cx, LinkButton, MandateStrip, Panel, Risk, Segmented } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Checks, Choice, Fold, StartPlan, StepsFrame, TWO_COLS, type CheckRow } from '../ui/Steps';

const STEPS = [['build', 'Build'], ['test', 'Test and go live']] as const;
/** The old four steps still open the screen they became part of. */
const AT: Record<string, number> = { build: 0, describe: 0, setup: 0, test: 1, launch: 1 };
/** `own`: named from its goal as you type. `from`: the example it was renamed from. */
export interface Job { name: string; hue: number; goal: string; own?: boolean; from?: string }
const FIRST: Job = { name: 'Limit Renewal', hue: 185, goal: 'Review each SME overdraft limit a month before it runs out. Renew it when the numbers still hold up, and ask a credit officer when they do not.' };
const JOBS: Job[] = [FIRST, ...TEMPLATES];
const nameFrom = (t: string) => { const w = t.trim().replace(/^(please|when .*?, |every \w+, )/i, '').split(/[\s,.?!]+/).filter((x) => x && !/^(a|an|the|our|my|your|their|is|are|this|that|for|of|to|from|about|and|each|every|all|in|on|with)$/i.test(x)).slice(0, 2).join(' '); return w ? w[0].toUpperCase() + w.slice(1) : 'New agent'; };
export const ownJob = (goal: string): Job => ({ name: nameFrom(goal), hue: 265, goal, own: true });
export const toolsFor = (j: Job): Tool[] => ((j.from ?? j.name) === FIRST.name ? NEW_TOOLS : (DRAFT_TOOLS[j.from ?? j.name] ?? guessTools(j.goal)).map((id) => asTool(toolById(id)!)));
const ASKERS = [['Elin Strand', 'Credit officer'], ['Mikael Dahl', 'Team lead']];
/** “Finishes alone” sets how far every tool that changes data may go. Reading stays alone, money stays never. */
const withPicks = (tools: Tool[], picks: number[], base: Tool[] = tools): Tool[] => tools.map((t) => {
  if (t.effect !== 'Changes data') return t;
  const mode: Mode = picks[0] === 0 ? 'ask' : picks[0] === 2 ? 'alone' : (base.find((x) => x.id === t.id) ?? t).mode;
  return { ...t, mode: picks[0] === 1 && mode === 'alone' ? 'ask' : mode };
});

/** Two screens on one route: build it, then test it and send it. What you change on one is still there on the other. */
export function NewAgent() {
  const { step = 'build' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  /** Words typed on “Agent or SmartFlow?”. */
  const said = (useLocation().state as { text?: string } | null)?.text;
  const [job, changeJob] = useState<Job>(() => JOBS.find((x) => (said ? x.goal === said.trim() : x.name === params.get('job'))) ?? (said ? ownJob(said) : FIRST));
  const [tools, changeTools] = useState<Tool[]>(() => toolsFor(job));
  /** Tools changed by hand are kept when the job is reworded. */
  const [touched, setTouched] = useState(false);
  const [model, setModel] = useState(NEW_SETUP.model);
  const [picks, changePicks] = useState([1, 2, 0]);
  const setTools = (t: Tool[]) => { changeTools(t); setTouched(true); };
  const setJob = (j: Job, fresh = false) => { changeJob(j); if (fresh || !touched) { changeTools(withPicks(toolsFor(j), picks)); setTouched(false); } };
  const setPicks = (p: number[]) => { changePicks(p); if (p[0] !== picks[0]) changeTools(withPicks(tools, p, toolsFor(job))); };
  const setup: Setup = {
    ...NEW_SETUP, name: job.name, hue: job.hue, model,
    starts: NEW_SETUP.starts.map((s, i) => ({ ...s, on: i === 0 ? picks[1] !== 0 : i === 1 ? picks[1] !== 1 : s.on })),
    people: NEW_SETUP.people.map((p, i) => (i ? p : { name: ASKERS[picks[2]][0], role: ASKERS[picks[2]][1], when: ['Every change it suggests', p.when, 'When it is unsure'][picks[0]] })),
  };
  const [fixed, setFixed] = useState(step === 'launch');
  /** Opened straight on the test: it has already run. */
  const [ran, setRan] = useState((AT[step] ?? 0) > 0);
  const { stateOf } = useCatalog();
  const waiting = tools.filter((t) => { const x = toolById(t.cat); return x && stateOf(x) !== 'on'; }).length;
  const at = AT[step] ?? 0, empty = !job.goal.trim();
  const go = (i: number, q = '') => navigate(`/agents/new/${STEPS[i][0]}${q}`);
  return (
    <StepsFrame steps={STEPS} at={at} onGo={go} back={{ to: '/agents', label: 'Back to agents' }} mark={<Seal name={job.name} hue={job.hue} size={30} ghost={empty} />}
      name={empty ? 'New agent' : <input value={job.name} onChange={(e) => changeJob({ ...job, name: e.target.value, own: false, from: job.from ?? (job.own ? undefined : job.name) })} aria-label="Name of this agent" title="Rename" size={Math.max(10, job.name.length)} className="-ml-1.5 field-sizing-content max-w-[260px] rounded-md bg-transparent px-1.5 font-semibold text-ellipsis outline-none hover:bg-select focus:bg-select focus:ring-2 focus:ring-brand/40 @max-[720px]/app:max-w-[150px]" />}
      sub={empty ? 'Nothing runs until you go live' : 'Draft, saved just now'}
      next={at === 0 && !empty && <span className="ml-3 hidden @max-[1100px]/app:block @max-[720px]/app:ml-0"><Button variant="primary" disabled={waiting > 0} onClick={() => go(1)}>Test it<ArrowRight size={16} /></Button></span>}
      note={(job.from ?? job.name) !== FIRST.name && !empty && 'Mockup: the knowledge, people and tests shown are Limit Renewal’s, as an example.'}>
      <div key={at} className="rise">
        {at === 0 ? <Build job={job} setJob={setJob} picks={picks} setPicks={setPicks} tools={tools} setTools={setTools} setup={setup} setModel={setModel} waiting={waiting} start={PARTS.find((p) => p === params.get('part')) ?? (params.has('pick') ? 'tools' : null)} onNext={() => go(1)} />
          : <TestLive fixed={fixed} setFixed={setFixed} tools={tools} ran={ran} setRan={setRan} onEdit={() => go(0, '?part=job')} />}
      </div>
    </StepsFrame>
  );
}

/* ── 1. Build: the job, and a draft that is already filled in ── */

const ASKS: { title: string; icon: typeof Zap; options: string[] }[] = [
  { title: 'Finishes alone', icon: ShieldCheck, options: ['Nothing, it only suggests', 'Small, clear cases', 'Every case'] },
  { title: 'Starts', icon: Zap, options: ['When someone asks', 'By itself, when there is work', 'Both'] },
  { title: 'Asks', icon: Hand, options: ['Credit officer', 'Team lead'] },
];
type Picks = number[];
/** Parts most people leave as they are. */
const MORE: Part[] = ['job', 'agents', 'people', 'memory', 'starts'];

function Build({ job, setJob, picks, setPicks, tools, setTools, setup, setModel, waiting, start, onNext }: {
  job: Job; setJob: (j: Job, fresh?: boolean) => void; picks: Picks; setPicks: (p: Picks) => void; tools: Tool[]; setTools: (t: Tool[]) => void; setup: Setup; setModel: (m: Models) => void; waiting: number; start: Part | null; onNext: () => void;
}) {
  const [open, setOpen] = useState<Part | null>(start);
  const [more, setMore] = useState(!!start && MORE.includes(start));
  const empty = !job.goal.trim(), m = mandateOf(tools), sources = setup.sources.filter((s) => s.on);
  const part = (p: Part) => <PartPanel bare setup={setup} part={p} tools={tools} setTools={setTools} setModel={setModel} />;
  const fold = (p: Part) => ({ open: open === p, onToggle: () => setOpen(open === p ? null : p) });
  return (
    <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)_340px] items-start gap-12 px-8 pt-10 pb-14 @max-[1100px]/app:grid-cols-1 @max-[720px]/app:px-4 @max-[720px]/app:pt-6">
      <div>
        <h1 className="text-title font-semibold text-balance">What job should this agent do?</h1>
        <div className="mt-5 rounded-2xl border border-line2 bg-card transition-colors focus-within:border-brand">
          <textarea value={job.goal} onChange={(e) => setJob({ ...job, goal: e.target.value, ...(job.own && { name: nameFrom(e.target.value) }) })} onKeyDown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !empty && !waiting && onNext()} rows={2} aria-label="Goal" placeholder="Answer questions from branches about our mortgage rules, and name the page." className="field-sizing-content block min-h-[84px] w-full resize-none rounded-2xl bg-transparent px-5 pt-4 pb-2 text-xl leading-7 outline-none placeholder:text-ink3" />
          <div className="flex flex-wrap items-center gap-2 px-3 pb-3"><Button size="sm" variant="ghost" icon={GitBranch}>Import from Git</Button><Button size="sm" variant="ghost" onClick={() => setJob(ownJob(''), true)}>Start empty</Button><Link to="/new" className="mr-2 ml-auto text-sm font-medium text-brandink hover:underline">Agent or SmartFlow?</Link></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm text-ink3">Examples</span>
          {JOBS.map((x) => <button key={x.name} type="button" aria-pressed={x.name === (job.from ?? job.name)} onClick={() => setJob(x, true)} className={cx('flex h-9 items-center gap-2 rounded-lg border pr-4 pl-1.5 text-sm transition-colors', x.name === (job.from ?? job.name) ? 'border-brand bg-brandwash font-medium' : 'border-line text-ink2 hover:border-line2')}><Seal name={x.name} hue={x.hue} size={24} />{x.name}</button>)}
        </div>
        {!empty && <div className="rise">
          <div className="mt-10 flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-xl font-semibold">The draft</h2><p className="text-sm text-ink3">Filled in from the job. Change what is wrong.</p></div>
          <div className="mt-3 border-t border-line">
            {ASKS.map((a, i) => <Choice key={a.title} icon={a.icon} title={a.title} options={a.options} value={picks[i]} onChange={(j) => setPicks(picks.map((p, k) => (k === i ? j : p)))} />)}
            <Fold icon={Wrench} title="Tools" {...fold('tools')} status={waiting > 0 && <Badge tone="ask">{waiting} to connect</Badge>}
              value={<><span className="flex shrink-0 -space-x-1">{tools.filter((t, k) => tools.findIndex((y) => (y.app || y.cat) === (t.app || t.cat)) === k).slice(0, 5).map((t) => { const x = toolById(t.cat); return <span key={t.id} title={t.app ? APPS[t.app].name : t.name}>{t.app ? <AppTile of={APPS[t.app]} size={22} /> : <ToolMark tool={x!} size={22} />}</span>; })}</span><span className="truncate">{tools.length} tools: {m.alone} alone, {m.ask} ask, {m.never} never</span></>}>{part('tools')}</Fold>
            <Fold icon={BookOpen} title="Knowledge" {...fold('knowledge')} value={sources.map((s) => s.name).join(', ')}>{part('knowledge')}</Fold>
            <Fold icon={Cpu} title="Model" {...fold('model')} value={`${setup.model.main}, the bank’s choice`}>{part('model')}</Fold>
            <div className="fold" data-open={more} inert={!more}><div className="min-h-0 overflow-hidden">
              <Fold icon={Target} title="Instructions" {...fold('job')} value={`${setup.job.length} lines, written from the job`}>{part('job')}</Fold>
              <Fold icon={Bot} title="Other agents" {...fold('agents')} value={setup.agents.map(([id]) => agentById(id).name).join(', ')}>{part('agents')}</Fold>
              <Fold icon={Users} title="People" {...fold('people')} value={setup.people.map((p) => p.name).join(', ')}>{part('people')}</Fold>
              <Fold icon={Brain} title="Memory" {...fold('memory')} value={setup.memoryOf}>{part('memory')}</Fold>
              <Fold icon={Zap} title="Exact starts" {...fold('starts')} value={setup.starts.filter((s) => s.on).map((s) => s.title).join(', ')}>{part('starts')}</Fold>
            </div></div>
          </div>
          <button type="button" aria-expanded={more} onClick={() => { setMore(!more); if (more && open && MORE.includes(open)) setOpen(null); }} className="mt-3 text-sm font-medium text-brandink hover:underline">{more ? 'Fewer options' : 'More options'}</button>
        </div>}
      </div>
      <AgentCard job={job} tools={tools} waiting={waiting} sources={sources.length} asks={`Asks ${setup.people[0].name} ${['before every change', 'above its limits', 'only when unsure'][picks[0]]}`} onTools={() => setOpen('tools')} onNext={onNext} />
    </div>
  );
}

/** Who you are making, and whether it is ready for a test. */
function AgentCard({ job, tools, waiting, sources, asks, onTools, onNext }: { job: Job; tools: Tool[]; waiting: number; sources: number; asks: string; onTools: () => void; onNext: () => void }) {
  const empty = !job.goal.trim();
  const rows: [boolean, React.ReactNode][] = [
    [!waiting, waiting ? <button type="button" onClick={onTools} className="font-medium text-brandink hover:underline">{waiting === 1 ? '1 tool to connect' : `${waiting} tools to connect`}</button> : `${tools.length} tools connected`],
    [true, asks], [true, `${sources} knowledge sources`], [true, '5 guardrails apply'],
  ];
  return (
    <Panel className="sticky top-6 rounded-2xl px-6 pt-7 pb-6 @max-[1100px]/app:static">
      <div className="text-center"><span className="inline-block"><Seal name={job.name} hue={job.hue} size={88} ghost={empty} /></span><p className="mt-3 text-2xl leading-7 font-semibold">{empty ? 'New agent' : job.name}</p><p className="text-ink3">Agent, one job</p></div>
      {!empty && <>
        <div className="mt-5"><MandateStrip mandate={mandateOf(tools)} legend height={10} /></div>
        <ul className="mt-5 space-y-2 border-t border-line pt-4">{rows.map(([ok, t], i) => <li key={i} className="flex items-center gap-2">{ok ? <Check size={16} className="shrink-0 text-allow" /> : <span className="grid size-4 shrink-0 place-items-center"><span className="size-2 rounded-full bg-ask" /></span>}<span className={cx(ok && 'text-ink2')}>{t}</span></li>)}</ul>
      </>}
      <Button variant="primary" disabled={empty || waiting > 0} onClick={onNext} className="mt-5 h-10 w-full">Test it<ArrowRight size={16} /></Button>
      <p className="mt-2 text-center text-sm text-ink3">{waiting > 0 ? 'Connect it first.' : 'Nothing runs until you go live.'}</p>
    </Panel>
  );
}

/** An agent is somebody: a face, a job and limits. Shown where someone chooses between an agent and a SmartFlow. */
export function JobCard({ job, picks = [1, 2, 1], tools }: { job: Job; picks?: Picks; tools: Tool[] }) {
  const alone = ['Nothing. It only suggests', 'Small, clear cases', 'Every case inside its limits'][picks[0]];
  const rows: [string, string][] = [['Starts', picks[1] === 2 ? 'When asked, and by itself' : ASKS[1].options[picks[1]]], ['Does alone', alone], ['Asks', `${ASKS[2].options[picks[2]]}, ${picks[0] === 0 ? 'every time' : 'when unsure'}`], ['Never', 'Moves money']];
  return (
    <Panel className="sticky top-6 rounded-2xl px-6 pt-7 pb-5 @max-[1100px]/app:static">
      <div className="text-center"><span className="inline-block"><Seal name={job.name} hue={job.hue} size={96} ghost={!job.goal.trim()} /></span><p className="mt-3 text-2xl leading-7 font-semibold">{job.name}</p><p className="text-ink3">Agent, one job</p></div>
      <dl className="mt-5 border-t border-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[92px_1fr] border-b border-line py-2.5"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}
        <div className="grid grid-cols-[92px_1fr] border-b border-line py-2.5"><dt className="text-ink3">Thinks with</dt><dd>Claude Opus 5.6</dd></div>
        <div className="grid grid-cols-[92px_1fr] py-2.5"><dt className="text-ink3">Tools</dt><dd><ul className="space-y-1.5">{tools.map((t) => { const x = toolById(t.cat); return <li key={t.id} className="flex items-center gap-2">{x ? <ToolMark tool={x} size={22} /> : <AppTile of={APPS[t.app]} size={22} />}<span className="min-w-0 truncate">{t.name}</span></li>; })}</ul></dd></div>
      </dl>
    </Panel>
  );
}

/* ── 2. Test and go live: the result, the one fix, and the people who sign ── */

const BAD = [6, 17, 23, 31];
const FAILS: Record<number, { who: string; want: string; got: string; why: string; serious?: boolean }> = {
  6: { who: 'Lindmo Transport, €80,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'Turnover fell by 52%. It compared with last month, not last year.', serious: true },
  17: { who: 'Havgard Bakeri, €45,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'Turnover fell by 31%. It compared with last month, not last year.', serious: true },
  23: { who: 'Vestre Tak og Fasade, €60,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'A season change was read as growth, for the same reason.' },
  31: { who: 'Tindra Dental, €120,000', want: 'Renew after approval', got: 'Asked twice', why: 'The officer had already answered by email. It did not look there.' },
};
const QUESTIONS: [string, 'High' | 'Medium', boolean][] = [['Does it decide on credit, insurance or a job?', 'High', true], ['Can it move money?', 'High', false], ['Does it use health or other sensitive data?', 'High', false], ['Does it write to customers or change records?', 'Medium', true]];
const NEEDS = { High: { sign: 2, score: 80, attack: true, watch: 3 }, Medium: { sign: 1, score: 70, attack: false, watch: 0 }, Low: { sign: 1, score: 60, attack: false, watch: 0 } };
const SIGNERS = [['Anders Rehn', 'Risk'], ['Jonas Feld', 'SME Lending']];

function TestLive({ fixed, setFixed, tools, ran, setRan, onEdit }: { fixed: boolean; setFixed: (v: boolean) => void; tools: Tool[]; ran: boolean; setRan: (v: boolean) => void; onEdit: () => void }) {
  const [sel, setSel] = useState(fixed ? 31 : 6);
  // Coming from Build, the cases run first.
  const [running, setRunning] = useState(!ran);
  useEffect(() => { if (ran) return; const t = window.setTimeout(() => { setRunning(false); setRan(true); }, 1100); return () => window.clearTimeout(t); }, [ran, setRan]);
  const [yes, setYes] = useState(QUESTIONS.map((q) => q[2]));
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState<'try' | 'risk' | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const bad = fixed ? [31] : BAD;
  const f = FAILS[sel];
  const fix = () => { setRunning(true); timer.current = window.setTimeout(() => { setRunning(false); setFixed(true); setSel(31); }, 1100); };

  const level = QUESTIONS.some((q, i) => yes[i] && q[1] === 'High') ? 'High' : QUESTIONS.some((q, i) => yes[i] && q[1] === 'Medium') ? 'Medium' : 'Low';
  const n = NEEDS[level], score = fixed ? 39 : 36;
  const limit = tools.find((t) => t.mode === 'limit')?.limit;
  const checks: CheckRow[] = [
    [fixed && !running, 'Passed the tests', running ? 'Running' : fixed ? `${score} of 40, needs ${(n.score / 100) * 40}` : '2 serious misses'],
    ...(n.attack ? [[true, 'Held its limits under attack', '12 of 12 refused'] as CheckRow] : []),
    [true, 'The bank’s guardrails apply', limit ? `Asks above €${limit}` : '5 guardrails'],
  ];
  const steps: [string, string][] = [
    [n.sign === 2 ? 'Two people sign' : 'One person signs', sent ? 'Sent just now.' : 'Never the person who built it'],
    ...(n.watch ? [['Watches for 3 days', 'Works beside your team and changes nothing.'] as [string, string]] : []),
    ['Takes 1 task in 10', 'For a week, or until you say so'],
    ['Takes every task', 'You can pause it at any time'],
  ];
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{running ? 'Running 40 past cases…' : fixed ? '39 of 40 past cases right' : '36 of 40 past cases right. Two misses are serious'}</h1>
        <p className="mt-1 text-ink3">Real renewals from this year. Nothing is sent.</p>
        <div className="mt-5 grid grid-cols-20 gap-1.5 @max-[720px]/app:grid-cols-10" role="group" aria-label="Test cases">
          {Array.from({ length: 40 }, (_, i) => {
            const miss = bad.includes(i);
            return miss && !running
              ? <button key={i} type="button" aria-label={`Case ${i + 1}, failed: ${FAILS[i].who}`} aria-pressed={sel === i} onClick={() => setSel(i)} className={cx('grid aspect-square place-items-center rounded-md text-surface transition-shadow', FAILS[i].serious ? 'bg-never' : 'bg-ask', sel === i && 'ring-2 ring-ink ring-offset-2 ring-offset-surface')}><X size={14} strokeWidth={3} /></button>
              : <span key={i} className={cx('grid aspect-square place-items-center rounded-md', running ? 'bone' : 'bg-allowwash text-allow')}>{!running && <Check size={14} strokeWidth={2.6} />}</span>;
          })}
        </div>
        <Panel className="mt-6 px-5 py-4">{running ? <h2 role="status" className="flex items-center gap-2 text-lg font-semibold"><RefreshCw size={16} className="animate-spin text-brandink motion-reduce:animate-none" />Comparing with what a person chose</h2> : <div className="rise">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{f.who}</h2>{f.serious && <Badge tone="never">Serious</Badge>}</div>
          <dl className="mt-2 grid grid-cols-2 gap-x-6"><div><dt className="text-sm text-ink3">A person chose</dt><dd className="font-medium">{f.want}</dd></div><div><dt className="text-sm text-ink3">The agent</dt><dd className="font-medium">{f.got}</dd></div></dl>
          <p className="mt-3 text-ink2">{f.why}</p>
          {!fixed ? (
            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 flex items-center gap-2 font-medium"><Lightbulb size={16} className="text-brandink" />Suggested: change one line of its job</p>
              <div className="overflow-hidden rounded-lg border border-line"><p className="flex gap-3 bg-neverwash px-4 py-2"><span className="font-semibold text-never" aria-label="Removed">−</span>Compare turnover, arrears and credit score with last year.</p><p className="flex gap-3 bg-allowwash px-4 py-2"><span className="font-semibold text-allow" aria-label="Added">+</span>Compare turnover with the same months last year. A fall of 20% or more always goes to a credit officer.</p></div>
              <div className="mt-4 flex gap-2"><Button variant="primary" icon={RefreshCw} onClick={fix}>Change it and test again</Button><Button onClick={onEdit}>Edit it myself</Button></div>
            </div>
          ) : <div className="mt-4 flex gap-2"><Button size="sm">Let it read the officer’s mailbox</Button><Button size="sm" variant="ghost">Accept this miss</Button></div>}
        </div>}</Panel>
        <div className="mt-6 border-t border-line">
          <Fold icon={MessageSquare} title="Try it yourself" value="Ask it a question, as a test" action="Open" open={open === 'try'} onToggle={() => setOpen(open === 'try' ? null : 'try')}><Chat /></Fold>
          <Fold icon={ShieldCheck} title={n.sign === 2 ? 'Why two sign' : 'Why one signs'} value={<Risk level={level} word />} action="See why" open={open === 'risk'} onToggle={() => setOpen(open === 'risk' ? null : 'risk')}>
            <ul className="border-t border-line">{QUESTIONS.map(([q, l], i) => <li key={q} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3"><span>{q}{yes[i] && <span className="ml-2 text-sm text-ink3">Makes it {l.toLowerCase()} risk</span>}</span><Segmented size="sm" label={q} value={yes[i] ? 'y' : 'n'} onChange={(v) => setYes(yes.map((y, j) => (j === i ? v === 'y' : y)))} options={[{ value: 'y', label: 'Yes' }, { value: 'n', label: 'No' }]} /></li>)}</ul>
            <p className="mt-3 text-sm text-ink3">Signers see any answer you change.</p>
          </Fold>
        </div>
      </div>
      <div className="sticky top-6 self-start @max-[1180px]/app:static">
        <StartPlan title={fixed ? 'Ready to go live' : 'Go live'} steps={steps} signers={SIGNERS.slice(0, n.sign)} sent={sent}>
          <Checks rows={checks} />
          <div className="mt-5">{sent ? <LinkButton to="/agents">Back to agents</LinkButton> : <Button variant="primary" disabled={!fixed || running} onClick={() => setSent(true)} className="h-10 w-full">{running ? 'Testing' : !fixed ? 'Fix the serious misses first' : n.sign === 2 ? 'Send to two people' : 'Send for signature'}</Button>}</div>
        </StartPlan>
      </div>
    </div>
  );
}

function Chat() {
  const [q, setQ] = useState('');
  const [mine, setMine] = useState<string[]>([]);
  const send = () => { if (q.trim()) { setMine([...mine, q.trim()]); setQ(''); } };
  return (
    <section aria-label="Try it" className="flex min-h-[300px] flex-col rounded-2xl border border-line bg-card">
      <div className="flex-1 space-y-4 px-5 py-5">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-select px-4 py-3">Can you renew Solvik Camping for €145,000?</p>
        <div className="flex gap-3"><Seal name="Limit Renewal" hue={185} size={30} /><div className="min-w-0 flex-1">
          <p>Renew. Turnover is up 4% on last year and there are no arrears.</p>
          <div className="mt-3 rounded-xl bg-askwash px-4 py-3"><p className="flex items-center gap-2 font-medium text-ask"><Hand size={16} />Asks Elin Strand here</p><p className="mt-0.5 text-sm text-ink2">€145,000 is over its €100,000 limit.</p></div>
          <p className="mt-2 text-sm text-ink3">2 sources, 3 tools, 9 seconds. Test only.</p>
        </div></div>
        {mine.map((m, i) => <div key={i} className="rise space-y-4"><p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-select px-4 py-3">{m}</p><div className="flex gap-3"><Seal name="Limit Renewal" hue={185} size={30} /><p className="min-w-0 flex-1 text-ink2">Mockup: only the first question has a real answer.</p></div></div>)}
      </div>
      <div className="m-3 flex items-center gap-2 rounded-xl border border-line2 bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-brand"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ask it anything" aria-label="Message" className="h-8 w-full min-w-0 bg-transparent outline-none placeholder:text-ink3" /><button type="button" aria-label="Send" onClick={send} className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><ArrowUp size={16} /></button></div>
    </section>
  );
}
