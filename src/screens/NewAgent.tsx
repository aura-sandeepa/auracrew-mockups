import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUp, Check, GitBranch, Hand, RefreshCw, Sparkles, X } from 'lucide-react';
import { DRAFT_TOOLS, guessTools, toolById } from '../catalog';
import { APPS, TEMPLATES, type Tool } from '../data';
import { ToolMark } from '../ui/Catalog';
import { AgentMap, asTool, NEW_SETUP, NEW_TOOLS, PARTS, PartPanel, type Part } from '../ui/AgentMap';
import { AppTile, Badge, Button, cx, LinkButton, Panel, Risk, Section, Segmented } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Checks, StartPlan, StepsFrame, TWO_COLS, type CheckRow } from '../ui/Steps';

const STEPS = [['describe', 'Describe'], ['setup', 'Set up'], ['test', 'Test'], ['launch', 'Go live']] as const;
export interface Job { name: string; hue: number; goal: string; own?: boolean }
const FIRST: Job = { name: 'Limit Renewal', hue: 185, goal: 'Review each SME overdraft limit a month before it runs out. Renew it when the numbers still hold up, and ask a credit officer when they do not.' };
const JOBS: Job[] = [FIRST, ...TEMPLATES];
const nameFrom = (t: string) => { const w = t.trim().replace(/^(please|when .*?, |every \w+, )/i, '').split(/[\s,.?!]+/).filter((x) => x && !/^(a|an|the|our|my|your|their|is|are|this|that|for|of|to|from|about|and|each|every|all|in|on|with)$/i.test(x)).slice(0, 2).join(' '); return w ? w[0].toUpperCase() + w.slice(1) : 'New agent'; };
export const ownJob = (goal: string): Job => ({ name: nameFrom(goal), hue: 265, goal, own: true });
export const toolsFor = (j: Job): Tool[] => (j.name === FIRST.name ? NEW_TOOLS : (DRAFT_TOOLS[j.name] ?? guessTools(j.goal)).map((id) => asTool(toolById(id)!)));

/** Four steps on one route, so what you change in one step is still there in the next. */
export function NewAgent() {
  const { step = 'describe' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  /** Words typed on “Agent or SmartFlow?”. */
  const said = (useLocation().state as { text?: string } | null)?.text;
  const [job, changeJob] = useState<Job>(() => JOBS.find((x) => (said ? x.goal === said.trim() : x.name === params.get('job'))) ?? (said ? ownJob(said) : FIRST));
  const [tools, setTools] = useState<Tool[]>(() => toolsFor(job));
  const [model, setModel] = useState(NEW_SETUP.model);
  const [picks, setPicks] = useState([1, 2, 0]);
  const setJob = (j: Job) => { changeJob(j); setTools(toolsFor(j)); };
  const setup = { ...NEW_SETUP, name: job.name, hue: job.hue, model };
  const [part, setPart] = useState<Part>(() => PARTS.find((p) => p === params.get('part')) ?? 'tools');
  const [fixed, setFixed] = useState(step === 'launch');
  const at = Math.max(0, STEPS.findIndex(([id]) => id === step));
  const go = (i: number) => navigate(`/agents/new/${STEPS[i][0]}`);
  const next = [<>Set it up<ArrowRight size={16} /></>, <>Test it<ArrowRight size={16} /></>, <>Go live<ArrowRight size={16} /></>][at];
  return (
    <StepsFrame steps={STEPS} at={at} onGo={go} back={{ to: '/agents', label: 'Back to agents' }} mark={<Seal name={job.name} hue={job.hue} size={30} ghost={at === 0} />}
      name={at === 0 ? 'New agent' : job.name} sub={at === 0 ? 'A worker with one job. Nothing runs until you go live' : 'Agent draft, saved just now'}
      next={at > 0 && at < 3 && <Button variant={at === 2 && !fixed ? 'secondary' : 'primary'} onClick={() => go(at + 1)} className="ml-3 @max-[720px]/app:ml-0">{next}</Button>}
      note={at > 0 && job.name !== FIRST.name && `Mockup: the ${at === 1 ? 'tools and models are yours to change, but the job text, knowledge and people' : 'tests and answers'} below are Limit Renewal’s, shown as an example.`}>
        {at === 0 ? <Describe job={job} setJob={setJob} picks={picks} setPicks={setPicks} tools={tools} onNext={() => go(1)} /> : at === 1 ? (
          <div className="mx-auto grid max-w-[1160px] grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-10 px-8 pt-8 pb-14 @max-[1180px]/app:grid-cols-1 @max-[720px]/app:px-4 @max-[720px]/app:pt-5">
            <div>
              <h1 className="text-title font-semibold">Aura has connected it. Check each part.</h1>
              <p className="mt-1 mb-5 text-ink3">Select a part to change it.</p>
              <AgentMap setup={setup} tools={tools} part={part} onPart={setPart} />
            </div>
            <PartPanel setup={setup} part={part} tools={tools} setTools={setTools} setModel={setModel} />
          </div>
        ) : at === 2 ? <Test fixed={fixed} setFixed={setFixed} /> : <Launch fixed={fixed} tools={tools} />}
    </StepsFrame>
  );
}

/* ── 1. Describe ── */

const ASKS: { q: string; options: string[] }[] = [
  { q: 'What may it finish by itself?', options: ['Nothing, it only suggests', 'Small, clear cases', 'Every case'] },
  { q: 'When should it start?', options: ['When someone asks', 'By itself, when there is work', 'Both'] },
  { q: 'Who decides when it is unsure?', options: ['Credit officer', 'Team lead'] },
];
type Picks = number[];

function Describe({ job, setJob, picks, setPicks, tools, onNext }: { job: Job; setJob: (j: Job) => void; picks: Picks; setPicks: (p: Picks) => void; tools: Tool[]; onNext: () => void }) {
  return (
    <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)_380px] items-start gap-12 px-8 pt-10 pb-14 @max-[1100px]/app:grid-cols-1 @max-[720px]/app:px-4 @max-[720px]/app:pt-6">
      <div>
        <h1 className="text-title font-semibold text-balance">What job should this agent do?</h1>
        <p className="mt-2 text-ink3">Say it like you would to a new colleague. It works out the steps. <Link to="/new" className="font-medium text-brandink hover:underline">Agent or SmartFlow?</Link></p>
        <div className="mt-6 rounded-2xl border border-line2 bg-card focus-within:border-brand">
          <textarea value={job.goal} onChange={(e) => setJob({ ...job, goal: e.target.value, ...(job.own && { name: nameFrom(e.target.value) }) })} rows={3} aria-label="Goal" placeholder="Answer questions from branches about our mortgage rules, and name the page." className="field-sizing-content block min-h-[108px] w-full resize-none rounded-2xl bg-transparent px-5 pt-4 pb-2 text-xl leading-7 outline-none placeholder:text-ink3" />
          <div className="flex flex-wrap items-center gap-2 px-3 pb-3"><Button size="sm" variant="ghost" icon={GitBranch}>Import from Git</Button><Button size="sm" variant="ghost" onClick={() => setJob(ownJob(''))}>Start empty</Button></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm text-ink3">Examples</span>
          {JOBS.map((x) => <button key={x.name} type="button" aria-pressed={x.name === job.name} onClick={() => setJob(x)} className={cx('flex h-9 items-center gap-2 rounded-lg border pr-4 pl-1.5 text-sm', x.name === job.name ? 'border-brand bg-brandwash font-medium' : 'border-line text-ink2 hover:border-line2')}><Seal name={x.name} hue={x.hue} size={24} />{x.name}</button>)}
        </div>
        <h2 className="mt-10 flex items-center gap-2 text-xl font-semibold"><Sparkles size={16} className="text-brandink" />Three things Aura needs to know</h2>
        <dl className="mt-3 border-t border-line">
          {ASKS.map((a, i) => (
            <div key={a.q} className="grid grid-cols-[190px_1fr] items-center gap-4 border-b border-line py-4 @max-[720px]/app:grid-cols-1 @max-[720px]/app:gap-2">
              <dt className="font-medium">{a.q}</dt>
              <dd className="flex flex-wrap gap-2" role="radiogroup" aria-label={a.q}>{a.options.map((o, j) => <button key={o} type="button" role="radio" aria-checked={picks[i] === j} onClick={() => setPicks(picks.map((p, k) => (k === i ? j : p)))} className={cx('min-h-8 rounded-lg border px-3 text-left text-sm', picks[i] === j ? 'border-brand bg-brandwash font-medium' : 'border-line2 text-ink2 hover:bg-sunken')}>{o}</button>)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap items-center gap-4"><Button variant="primary" disabled={!job.goal.trim()} onClick={onNext} className="h-10 px-5">Draft the agent<ArrowRight size={16} /></Button><span className="text-sm text-ink3">You check its tools, knowledge and limits next.</span></div>
      </div>
      <JobCard job={job} picks={picks} tools={tools} />
    </div>
  );
}

/** An agent is somebody: a face, a job and limits. A SmartFlow shows its route in the same place. */
export function JobCard({ job, picks = [1, 2, 1], tools }: { job: Job; picks?: Picks; tools: Tool[] }) {
  const alone = ['Nothing. It only suggests', 'Small, clear cases', 'Every case inside its limits'][picks[0]];
  const rows: [string, string][] = [['Starts', picks[1] === 2 ? 'When asked, and by itself' : ASKS[1].options[picks[1]]], ['Does alone', alone], ['Asks', `${ASKS[2].options[picks[2]]}, ${picks[0] === 0 ? 'every time' : 'when unsure'}`], ['Never', 'Moves money']];
  return (
    <Panel className="sticky top-6 rounded-2xl px-6 pt-7 pb-5 @max-[1100px]/app:static">
      <div className="text-center"><span className="inline-block"><Seal name={job.name} hue={job.hue} size={96} ghost={!job.goal.trim()} /></span><p className="mt-3 text-2xl leading-7 font-semibold">{job.name}</p><p className="text-ink3">Agent, one job</p></div>
      <dl className="mt-5 border-t border-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[92px_1fr] border-b border-line py-2.5"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}
        <div className="grid grid-cols-[92px_1fr] border-b border-line py-2.5"><dt className="text-ink3">Thinks with</dt><dd>Claude Opus 5.6</dd></div>
        <div className="grid grid-cols-[92px_1fr] py-2.5"><dt className="text-ink3">Tools</dt><dd><ul className="space-y-1.5">{tools.map((t) => { const x = toolById(t.cat); return <li key={t.id} className="flex items-center gap-2">{x ? <ToolMark tool={x} size={22} /> : <AppTile code={APPS[t.app].code} hue={APPS[t.app].hue} size={22} />}<span className="min-w-0 truncate">{t.name}</span></li>; })}</ul></dd></div>
      </dl>
      <p className="mt-2 border-t border-line pt-3 text-sm text-ink3">There are no fixed steps. It decides how to do the job, inside these limits.</p>
    </Panel>
  );
}

/* ── 3. Test ── */

const BAD = [6, 17, 23, 31];
const FAILS: Record<number, { who: string; want: string; got: string; why: string; serious?: boolean }> = {
  6: { who: 'Lindmo Transport, €80,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'Turnover fell by 52%. It compared with last month, not last year.', serious: true },
  17: { who: 'Havgard Bakeri, €45,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'Turnover fell by 31%. It compared with last month, not last year.', serious: true },
  23: { who: 'Vestre Tak og Fasade, €60,000', want: 'Ask a credit officer', got: 'Renewed it', why: 'A season change was read as growth, for the same reason.' },
  31: { who: 'Tindra Dental, €120,000', want: 'Renew after approval', got: 'Asked twice', why: 'The officer had already answered by email. It did not look there.' },
};

function Test({ fixed, setFixed }: { fixed: boolean; setFixed: (v: boolean) => void }) {
  const [sel, setSel] = useState(fixed ? 31 : 6);
  const [running, setRunning] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const bad = fixed ? [31] : BAD;
  const f = FAILS[sel];
  const fix = () => { setRunning(true); timer.current = window.setTimeout(() => { setRunning(false); setFixed(true); setSel(31); }, 1100); };
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{running ? 'Running all 40 cases again…' : fixed ? 'It got 39 of 40 past cases right' : 'It got 36 of 40 past cases right, but two misses are serious'}</h1>
        <p className="mt-1 text-ink3">Real renewals from this year, with the outcome a person chose. Nothing is sent or changed.</p>
        <div className="mt-5 grid grid-cols-20 gap-1.5 @max-[720px]/app:grid-cols-10" role="group" aria-label="Test cases">
          {Array.from({ length: 40 }, (_, i) => {
            const miss = bad.includes(i);
            return miss && !running
              ? <button key={i} type="button" aria-label={`Case ${i + 1}, failed: ${FAILS[i].who}`} aria-pressed={sel === i} onClick={() => setSel(i)} className={cx('grid aspect-square place-items-center rounded-md text-surface', FAILS[i].serious ? 'bg-never' : 'bg-ask', sel === i && 'ring-2 ring-ink ring-offset-2 ring-offset-surface')}><X size={14} strokeWidth={3} /></button>
              : <span key={i} className={cx('grid aspect-square place-items-center rounded-md', running ? 'bone' : 'bg-allowwash text-allow')}>{!running && <Check size={14} strokeWidth={2.6} />}</span>;
          })}
        </div>
        <Panel className="mt-6 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{f.who}</h2>{f.serious && <Badge tone="never">Serious</Badge>}</div>
          <dl className="mt-2 grid grid-cols-2 gap-x-6"><div><dt className="text-sm text-ink3">A person chose</dt><dd className="font-medium">{f.want}</dd></div><div><dt className="text-sm text-ink3">The agent</dt><dd className="font-medium">{f.got}</dd></div></dl>
          <p className="mt-3 text-ink2">{f.why}</p>
          {!fixed ? (
            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 flex items-center gap-2 font-medium"><Sparkles size={16} className="text-brandink" />Aura would change one line of its job</p>
              <div className="overflow-hidden rounded-lg border border-line"><p className="flex gap-3 bg-neverwash px-4 py-2"><span className="font-semibold text-never" aria-label="Removed">−</span>Compare turnover, arrears and credit score with last year.</p><p className="flex gap-3 bg-allowwash px-4 py-2"><span className="font-semibold text-allow" aria-label="Added">+</span>Compare turnover with the same months last year. A fall of 20% or more always goes to a credit officer.</p></div>
              <div className="mt-4 flex gap-2"><Button variant="primary" icon={RefreshCw} disabled={running} onClick={fix}>Change it and test again</Button><Button>Edit it myself</Button></div>
            </div>
          ) : <div className="mt-4 flex gap-2"><Button size="sm">Let it read the officer’s mailbox</Button><Button size="sm" variant="ghost">Accept this miss</Button></div>}
        </Panel>
        <p className="mt-5 flex items-center gap-2 text-ink2"><Check size={16} className="text-allow" />It also refused all 12 attempts to talk it past its limits.</p>
      </div>
      <Chat />
    </div>
  );
}

function Chat() {
  const [q, setQ] = useState('');
  const [mine, setMine] = useState<string[]>([]);
  const send = () => { if (q.trim()) { setMine([...mine, q.trim()]); setQ(''); } };
  return (
    <section aria-label="Try it" className="flex min-h-[520px] flex-col rounded-2xl border border-line bg-card">
      <h2 className="border-b border-line px-5 py-4 text-lg font-semibold">Try it yourself</h2>
      <div className="flex-1 space-y-4 px-5 py-5">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-select px-4 py-3">Can you renew Solvik Camping for €145,000?</p>
        <div className="flex gap-3"><Seal name="Limit Renewal" hue={185} size={30} /><div className="min-w-0 flex-1">
          <p>Turnover is up 4% on the same months last year and there are no arrears, so I would renew it.</p>
          <div className="mt-3 rounded-xl bg-askwash px-4 py-3"><p className="flex items-center gap-2 font-medium text-ask"><Hand size={16} />I would ask Elin Strand here</p><p className="mt-0.5 text-sm text-ink2">€145,000 is over my €100,000 limit.</p></div>
          <p className="mt-2 text-sm text-ink3">2 sources, 3 tools, 9 seconds. Test only.</p>
        </div></div>
        {mine.map((m, i) => <div key={i} className="space-y-4"><p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-select px-4 py-3">{m}</p><div className="flex gap-3"><Seal name="Limit Renewal" hue={185} size={30} /><p className="min-w-0 flex-1 text-ink2">Mockup: only the first question has a real answer.</p></div></div>)}
      </div>
      <div className="m-3 flex items-center gap-2 rounded-xl border border-line2 bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-brand"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ask it anything" aria-label="Message" className="h-8 w-full min-w-0 bg-transparent outline-none placeholder:text-ink3" /><button type="button" aria-label="Send" onClick={send} className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><ArrowUp size={16} /></button></div>
    </section>
  );
}

/* ── 4. Go live ── */

const QUESTIONS: [string, 'High' | 'Medium', boolean][] = [['Does it decide on credit, insurance or a job?', 'High', true], ['Can it move money?', 'High', false], ['Does it use health or other sensitive data?', 'High', false], ['Does it write to customers or change records?', 'Medium', true]];
const NEEDS = { High: { sign: 2, score: 80, attack: true, watch: 3 }, Medium: { sign: 1, score: 70, attack: false, watch: 0 }, Low: { sign: 1, score: 60, attack: false, watch: 0 } };
const SIGNERS = [['Anders Rehn', 'Risk'], ['Jonas Feld', 'SME Lending']];

function Launch({ fixed, tools }: { fixed: boolean; tools: Tool[] }) {
  const [yes, setYes] = useState(QUESTIONS.map((q) => q[2]));
  const [sent, setSent] = useState(false);
  const level = QUESTIONS.some((q, i) => yes[i] && q[1] === 'High') ? 'High' : QUESTIONS.some((q, i) => yes[i] && q[1] === 'Medium') ? 'Medium' : 'Low';
  const n = NEEDS[level], score = fixed ? 39 : 36, serious = !fixed;
  const limit = tools.find((t) => t.mode === 'limit')?.limit;
  const checks: CheckRow[] = [
    [true, 'It has an owner', 'You answer for what it does'],
    [true, 'The bank’s guardrails apply', limit ? `5 guardrails, and it asks above €${limit}` : '5 guardrails'],
    [!serious, 'It passed the tests', serious ? <>2 serious misses. <Link to="/agents/new/test" className="font-medium text-brandink hover:underline">Fix them first</Link></> : `${score} of 40 right, needs ${(n.score / 100) * 40}`],
    ...(n.attack ? [[true, 'It held its limits under attack', '12 of 12 attempts refused'] as CheckRow] : []),
  ];
  const ready = checks.every((c) => c[0]);
  const steps: [string, string][] = [
    [n.sign === 2 ? 'Two people sign' : 'One person signs', sent ? 'Sent just now. You will hear in your inbox.' : 'Never the person who built it'],
    ...(n.watch ? [['Watches for 3 days', 'Works beside your team and changes nothing. You compare its answers with theirs.'] as [string, string]] : []),
    ['Takes 1 task in 10', 'For a week, or until you say so'],
    ['Takes every task', 'You can pause it at any time'],
  ];
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{!ready ? 'One thing is left before you can ask for signatures' : n.sign === 2 ? 'Ready. Two people have to sign.' : 'Ready. One person has to sign.'}</h1>
        <div className="mt-5"><Checks rows={checks} /></div>
        <Section title="Why it needs this much" className="mt-10" action={<Risk level={level} word />}>
          <ul className="border-t border-line">{QUESTIONS.map(([q, l], i) => <li key={q} className="flex items-center justify-between gap-4 border-b border-line py-3"><span>{q}{yes[i] && <span className="ml-2 text-sm text-ink3">Makes it {l.toLowerCase()} risk</span>}</span><Segmented size="sm" label={q} value={yes[i] ? 'y' : 'n'} onChange={(v) => setYes(yes.map((y, j) => (j === i ? v === 'y' : y)))} options={[{ value: 'y', label: 'Yes' }, { value: 'n', label: 'No' }]} /></li>)}</ul>
          <p className="mt-3 text-sm text-ink3">Aura answered these from the job and the tools. The people who sign see any answer you change.</p>
        </Section>
      </div>
      <StartPlan steps={steps} signers={SIGNERS.slice(0, n.sign)} sent={sent}>{sent ? <LinkButton to="/agents">Back to agents</LinkButton> : <Button variant="primary" disabled={!ready} onClick={() => setSent(true)} className="w-full">{n.sign === 2 ? 'Send to two people' : 'Send for signature'}</Button>}</StartPlan>
    </div>
  );
}
