import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, Check, CircleStop, Columns2, CornerLeftUp, Cpu, FileText, Plus, RefreshCw, Sparkles, Trash2, Undo2, Workflow, X } from 'lucide-react';
import { sourceOf, toolById, turnOn, useCatalog } from '../catalog';
import { AGENTS, agentById } from '../data';
import { backTo, buildRoute, groupsOf, groupStart, IDEAS, moved, readSentence, readText, shapeOf, toolsOf, without, type FlowIdea, type FlowStep, type StepKind } from '../flows';
import { ConnectDialog, ToolMark, ToolPicker } from '../ui/Catalog';
import { Badge, Button, cx, LinkButton, Panel, Section, Segmented, useReveal } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { low, Mark, RouteKey, RouteMap, when } from '../ui/RouteMap';
import { Checks, StartPlan, StepsFrame, TWO_COLS, type CheckRow } from '../ui/Steps';
import { KIND } from './SmartFlows';

const STEPS = [['describe', 'Describe'], ['route', 'Route'], ['test', 'Test'], ['launch', 'Go live']] as const;
const CASES = 40, NEEDS = 32;
type Picks = [number, number, number];
const START_PICKS: Picks = [0, 1, 0];
type NewStep = Omit<FlowStep, 'id'>;
type Edit = (r: FlowStep[], key?: string) => void;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The rule Aura suggests after a test becomes part of the route, on the rules step or else on the person. */
const withRule = (f: FlowIdea, r: FlowStep[]) => {
  const at = r.find((s) => s.kind === 'rules') ?? r.find((s) => s.id === 'person') ?? r.find((s) => s.kind === 'person') ?? r[r.length - 1];
  return r.map((s) => (s === at ? { ...s, added: f.rule } : s));
};

/** Four steps on one route, like a new agent, so what you change in one step is still there in the next. */
export function NewFlow() {
  const { step = 'describe' } = useParams();
  const idea = useSearchParams()[0].get('idea');
  /** Words typed on “Agent or SmartFlow?”. */
  const said = (useLocation().state as { text?: string } | null)?.text;
  const { stateOf } = useCatalog();
  const navigate = useNavigate();
  const at = Math.max(0, STEPS.findIndex(([id]) => id === step));
  const [flow, setFlow] = useState(() => IDEAS.find((x) => (said ? x.goal === said.trim() : x.id === idea)) ?? (said ? readText(said) : IDEAS[0]));
  const [text, setText] = useState(flow.goal);
  const [name, setName] = useState(flow.name);
  const [picks, setPicks] = useState<Picks>(START_PICKS);
  // Opened straight on a later step: what comes before it is already done.
  const [route, setRoute] = useState(() => {
    let r = buildRoute(flow, START_PICKS);
    if (at > 1) r = r.map((s) => (s.kind === 'agent' && !s.by ? { ...s, by: 'new' } : s));
    return at > 2 ? withRule(flow, r) : r;
  });
  /** Every change made by hand, so it can be undone. Typing in one field counts as one change. */
  const [past, setPast] = useState<{ route: FlowStep[]; key?: string }[]>([]);
  /** What a new answer on the first step threw away. */
  const [lost, setLost] = useState<{ flow: FlowIdea; text: string; name: string; picks: Picks; route: FlowStep[]; past: typeof past } | null>(null);
  const [tested, setTested] = useState(() => (at > 1 ? JSON.stringify(route) : ''));

  const go = (i: number) => navigate(`/smartflows/new/${STEPS[i][0]}${IDEAS.indexOf(flow) > 0 ? `?idea=${flow.id}` : ''}`);
  const begin = (f: FlowIdea, p: Picks, t = f.goal) => {
    if (past.length) setLost({ flow, text, name, picks, route, past });
    if (f.id !== flow.id || name === flow.name) setName(f.name);
    setFlow(f); setText(t); setPicks(p); setRoute(buildRoute(f, p)); setPast([]);
  };
  const edit: Edit = (r, key) => { setPast(key && past.at(-1)?.key === key ? past : [...past, { route, key }]); setRoute(r); setLost(null); };
  const undo = () => { const l = past.at(-1); if (l) { setRoute(l.route); setPast(past.slice(0, -1)); } };
  const restore = () => { if (!lost) return; setFlow(lost.flow); setText(lost.text); setName(lost.name); setPicks(lost.picks); setRoute(lost.route); setPast(lost.past); setLost(null); };

  const off = toolsOf(route, flow).map((x) => toolById(x.tool)!).find((t) => stateOf(t) !== 'on');
  const checks = inspect(flow, route, off && `${off.app ? sourceOf(off) : off.name} is not ${off.app ? 'connected' : 'switched on'}`), bad = checks.filter((c) => !c[0]).length;
  // Nothing serious gets past a person who decides every case.
  const fixed = route.some((s) => s.added || (s.kind === 'person' && s.when === undefined && s.id !== 'missing' && s.id !== 'check')), passed = !bad && fixed && tested === JSON.stringify(route);
  return (
    <StepsFrame steps={STEPS} at={at} onGo={go} back={{ to: '/smartflows', label: 'Back to SmartFlows' }}
      mark={<span className="grid size-[30px] shrink-0 place-items-center rounded-lg bg-brandwash text-brandink"><Workflow size={16} /></span>}
      name={at === 0 ? 'New SmartFlow' : <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name of this SmartFlow" title="Rename" size={Math.max(10, name.length)} className="-ml-1.5 field-sizing-content max-w-[260px] rounded-md bg-transparent px-1.5 font-semibold text-ellipsis outline-none hover:bg-select focus:bg-select focus:ring-2 focus:ring-brand/40 @max-[720px]/app:max-w-[150px]" />}
      sub={at === 0 ? 'A route of steps. Nothing runs until you go live' : 'SmartFlow draft, saved just now'}
      next={at === 1 && bad > 0 ? <Button onClick={() => document.getElementById('route-checks')?.scrollIntoView({ block: 'center', behavior: 'smooth' })} className="ml-3 @max-[720px]/app:ml-0">{count(bad, 'thing')} to fix</Button>
        : at > 0 && at < 3 && <Button variant={at === 1 || passed ? 'primary' : 'secondary'} onClick={() => go(at + 1)} className="ml-3 @max-[720px]/app:ml-0">{at === 1 ? 'Test it' : 'Go live'}<ArrowRight size={16} /></Button>}>
      {at === 0 ? <Describe flow={flow} text={text} picks={picks} route={route} begin={begin} lost={lost?.past.length ?? 0} restore={restore} onNext={() => go(1)} />
        : at === 1 ? <Route flow={flow} route={route} edit={edit} undo={past.length ? undo : undefined} checks={checks} />
        : at === 2 ? <Test flow={flow} route={route} edit={edit} checks={checks} fixed={fixed} tested={tested} setTested={setTested} onBack={() => go(1)} />
        : <Launch flow={flow} route={route} safe={!bad} passed={passed} go={go} />}
    </StepsFrame>
  );
}

const BLANK = { agent: 'New agent step', rules: 'New rules', tool: 'New action' };
/** Added, but nobody has said what it does; or an agent step without an agent. */
const unset = (s: FlowStep) => (s.kind === 'agent' && !s.by) || (s.kind === 'tool' && !s.tool) || !s.title.trim() || Object.values(BLANK).includes(s.title);

/** What makes a route unsafe or impossible to run. Worked out from the steps, so an edit changes the answer. */
function inspect(f: FlowIdea, route: FlowStep[], off?: string): CheckRow[] {
  const last = route.findIndex((s) => s.final), final = route[last]?.title;
  const before = (test: (s: FlowStep) => boolean) => (last < 0 ? route : route.slice(0, groupStart(route, last))).some(test);
  const todo = route.find(unset);
  const person = before((s) => s.kind === 'person' && s.id !== 'missing' && s.id !== 'check'), screened = before((s) => s.by === 'screening');
  return [
    [!todo && route.length > 1, 'Every step has someone to do it', route.length < 2 ? 'There are no steps yet' : !todo ? `${route.length} steps` : !todo.title.trim() ? 'One step has no name' : todo.kind === 'agent' && !todo.by ? `“${todo.title}” has no agent yet` : todo.kind === 'tool' && !todo.tool ? `“${todo.title}” has no tool yet` : `“${todo.title}” is not set up yet`],
    [person, 'A person can step in', !person ? 'Nobody can stop it' : final ? `Before “${final}”` : f.person.role],
    [screened || last < 0, 'Screening comes first', screened ? 'As the bank’s guardrail asks' : last < 0 ? 'Not needed, no money leaves' : `A guardrail would refuse “${final}”`],
    [!off, 'Every tool works', off ?? 'All connected'],
  ];
}

/* ── 1. Describe ── */

const PROCEDURES: [doc: string, pages: string, idea: string][] = [['Claims handling procedure', '14 pages', 'home-claim'], ['Opening a business account', '22 pages', 'onboarding'], ['Mortgage lending procedure', '31 pages', 'mortgage']];

function Describe({ flow, text, picks, route, begin, lost, restore, onNext }: { flow: FlowIdea; text: string; picks: Picks; route: FlowStep[]; begin: (f: FlowIdea, p: Picks, t?: string) => void; lost: number; restore: () => void; onNext: () => void }) {
  const [choosing, setChoosing] = useState(false);
  const [from, setFrom] = useState<[idea: string, doc: string] | null>(null);
  const own = flow.id === 'own', empty = !text.trim();
  const type = (t: string) => { const same = IDEAS.find((x) => x.goal === t.trim()); begin(same ?? readText(t), own || same === flow ? picks : START_PICKS, t); };
  const asks = ([
    ['What starts it?', flow.starts, 0],
    [`When does a ${low(flow.person.role)} decide?`, flow.person.whens.map((w) => w[0]), 1],
    ['What if something is missing?', ['Ask, and wait 5 days', 'Give it to a person'], 2],
  ] as [string, string[], number][]).filter((a) => a[1].length);
  const by = (k: StepKind) => route.filter((s) => s.kind === k).length;
  return (
    <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)_428px] items-start gap-12 px-8 pt-10 pb-14 @max-[1100px]/app:grid-cols-1 @max-[720px]/app:px-4 @max-[720px]/app:pt-6"><div>
      <h1 className="text-title font-semibold text-balance">What should happen, from start to finish?</h1>
      <p className="mt-2 text-ink3">Say the steps. Aura draws the route. Agents do some of them. <Link to="/new" className="font-medium text-brandink hover:underline">Agent or SmartFlow?</Link></p>
      <div className="mt-6 rounded-2xl border border-line2 bg-card focus-within:border-brand">
        <textarea value={text} onChange={(e) => type(e.target.value)} rows={3} aria-label="What should happen" placeholder="When a customer reports a lost card, block it, check the last payments and send a new card." className="field-sizing-content block min-h-[108px] w-full resize-none rounded-2xl bg-transparent px-5 pt-4 pb-2 text-xl leading-7 outline-none placeholder:text-ink3" />
        {from?.[0] === flow.id && !choosing && <p className="mx-5 mb-2 flex items-center gap-2 text-sm text-ink2"><BookOpen size={14} className="shrink-0 text-ink3" />Read from “{from[1]}”</p>}
        <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
          <Button size="sm" variant="ghost" icon={FileText} aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>Use a written procedure</Button>
          {!empty && <Button size="sm" variant="ghost" icon={X} onClick={() => { begin(readText(''), START_PICKS); setChoosing(false); }}>Clear</Button>}
        </div>
        {choosing && (
          <div className="border-t border-line p-2">
            <p className="px-3 py-1 text-sm text-ink3">From your bank’s knowledge</p>
            <ul>{PROCEDURES.map(([doc, pages, id]) => <li key={doc}><button type="button" onClick={() => { begin(IDEAS.find((x) => x.id === id)!, START_PICKS); setFrom([id, doc]); setChoosing(false); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-sunken"><FileText size={16} className="shrink-0 text-ink3" /><span className="flex-1 font-medium">{doc}</span><span className="text-sm text-ink3">{pages}</span></button></li>)}</ul>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-ink3">Examples</span>
        {IDEAS.map((x) => <button key={x.id} type="button" aria-pressed={x === flow} onClick={() => begin(x, START_PICKS)} className={cx('h-9 rounded-lg border px-4 text-sm', x === flow ? 'border-brand bg-brandwash font-medium' : 'border-line text-ink2 hover:border-line2')}>{x.name}</button>)}
      </div>
      {lost > 0 && <p role="status" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-askwash px-4 py-3 text-ink2"><span className="flex-1">The route was drawn again, without the {lost === 1 ? 'change' : `${lost} changes`} you made by hand.</span><Button size="sm" icon={Undo2} onClick={restore}>Bring {lost === 1 ? 'it' : 'them'} back</Button></p>}
      {empty ? (
        <div className="mt-8 flex flex-wrap items-center gap-4"><Button className="h-10 px-5" onClick={onNext}>Build it step by step<ArrowRight size={16} /></Button><span className="text-sm text-ink3">Or write a sentence above, and Aura lines up the steps.</span></div>
      ) : <>
        <h2 className="mt-11 flex items-center gap-2 text-xl font-semibold"><Sparkles size={16} className="text-brandink" />{asks.length === 2 ? 'Two' : 'Three'} things Aura needs to know</h2>
        <dl className="mt-3 border-t border-line">
          {asks.map(([q, options, i]) => (
            <div key={i} className="grid grid-cols-[190px_1fr] items-center gap-4 border-b border-line py-4 @max-[720px]/app:grid-cols-1 @max-[720px]/app:gap-2">
              <dt className="font-medium">{q}</dt>
              <dd className="flex flex-wrap gap-2" role="radiogroup" aria-label={q}>{options.map((o, j) => <button key={o} type="button" role="radio" aria-checked={picks[i] === j} onClick={() => picks[i] !== j && begin(flow, picks.map((p, k) => (k === i ? j : p)) as Picks, text)} className={cx('min-h-8 rounded-lg border px-3 text-left text-sm', picks[i] === j ? 'border-brand bg-brandwash font-medium' : 'border-line2 text-ink2 hover:bg-sunken')}>{o}</button>)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap items-center gap-4"><Button variant="primary" onClick={onNext} className="h-10 px-5">See the route<ArrowRight size={16} /></Button><span aria-live="polite" className="text-sm text-ink3">{count(route.length, 'step')}{[by('agent') && `${by('agent')} by ${by('agent') === 1 ? 'an agent' : 'agents'}`, by('person') && `${by('person')} by a person`].filter(Boolean).map((x) => `, ${x}`)}. You can change them next.</span></div>
      </>}
      </div>
      <Panel className="sticky top-6 rounded-2xl bg-canvas px-6 pt-5 pb-5 @max-[1100px]/app:static @max-[720px]/app:px-4">
        <h2 className="mb-4 text-center font-semibold">{empty ? 'Your route appears here' : 'The route'}</h2>
        {!empty && <><RouteMap route={route} flow={flow} /><RouteKey route={route} /></>}
      </Panel>
    </div>
  );
}

/* ── 2. The route ── */

type Addable = Exclude<StepKind, 'trigger'>;
const NEW_STEP: Record<Addable, { title: string; does: string; by: string; hint: string }> = {
  agent: { title: BLANK.agent, does: 'Say what it should do here', by: 'document-reader', hint: 'Reads, judges or writes' },
  rules: { title: BLANK.rules, does: 'The same case always gets the same answer', by: 'Lending rules', hint: 'Decides by fixed rules' },
  person: { title: 'A person decides', does: 'Has 1 working day, then it goes to their manager', by: 'Team lead', hint: 'Approves or corrects' },
  tool: { title: BLANK.tool, does: 'Uses the exact values from the steps before', by: '', hint: 'Does one thing with one tool' },
  wait: { title: 'Wait for an answer', does: 'Sends one message and waits up to 5 days', by: 'Email', hint: 'Until someone replies' },
};
const BY: Record<Exclude<Addable, 'agent' | 'tool'>, [string, string[]]> = {
  rules: ['Decision table', ['Claims rules', 'Customer risk score', 'Lending rules', 'Match rules']],
  person: ['Who', ['Claims handler', 'KYC analyst', 'Credit officer', 'Financial Crime analyst', 'Team lead']],
  wait: ['Asks by', ['Email', 'Text message', 'Customer portal']],
};

const doer = (s: FlowStep, f: FlowIdea) => { const t = toolById(s.tool); return s.kind === 'tool' ? (t ? (t.app ? sourceOf(t) : t.name) : s.by) : s.kind !== 'agent' ? s.by : s.by === 'new' ? (f.needs?.name ?? '') : agentById(s.by).name; };

const SCREEN: NewStep = { kind: 'agent', title: 'Screen everyone involved', does: 'Checks sanctions and PEP lists', by: 'screening', stop: 'A match stops it and goes to Financial Crime' };

function Route({ flow, route, edit, undo, checks }: { flow: FlowIdea; route: FlowStep[]; edit: Edit; undo?: () => void; checks: CheckRow[] }) {
  const [sel, setSel] = useState((route.find(unset) ?? route.find((s) => s.kind === 'person') ?? route[0]).id);
  const [adding, setAdding] = useState<number | null>(route.length === 1 ? 1 : null);
  const [view, setView] = useState<'list' | 'map'>(useSearchParams()[0].get('view') === 'map' ? 'map' : 'list');
  const [connect, setConnect] = useState<string>();
  const { stateOf } = useCatalog();
  const [panel, reveal] = useReveal<HTMLDivElement>();
  const i = Math.max(0, route.findIndex((s) => s.id === sel)), s = route[i];
  const insert = (at: number, ...xs: NewStep[]) => {
    const n = Math.max(0, ...route.map((r) => Number(r.id.split('added-')[1] ?? 0))) + 1;
    edit([...route.slice(0, at), ...xs.map((x, k) => ({ id: `added-${n + k}`, ...x })), ...route.slice(at)]);
    setSel(`added-${n}`); setAdding(null); reveal();
  };
  const set = (patch: Partial<FlowStep>) => edit(route.map((x) => (x.id === s.id ? { ...x, ...patch } : x)), `${s.id} ${Object.keys(patch)}`);
  const move = (d: 1 | -1) => { const r = moved(route, s.id, d); if (r) edit(r); };
  const remove = () => { setSel((route[i + 1] ?? route[i - 1]).id); setAdding(null); edit(without(route, s.id)); };
  // Where a step still matters: before the one that cannot be taken back, or else before the last.
  const final = route.findIndex((x) => x.final), early = groupStart(route, final < 0 ? Math.max(1, route.length - 1) : final);
  const show = (id: string) => { setSel(id); reveal(); };
  const fixes: [string, () => void][] = [
    route.length < 2 ? ['Add a step', () => setAdding(1)] : ['Show it', () => show((route.find(unset) ?? s).id)],
    ['Add a person', () => insert(early, { kind: 'person', title: `${flow.person.role} decides`, does: flow.steps.find((x) => x.id === 'person')?.does ?? 'Sees everything found so far', by: flow.person.role })],
    ['Put it first', () => {
      const own = route.find((x) => x.by === 'screening'), rest = own ? without(route, own.id) : route, it = route.find((x) => x.by === 'screening') ?? { ...(flow.steps.find((x) => x.by === 'screening') ?? { ...SCREEN, id: 'screen' }) };
      const to = Math.max(1, rest.findIndex((x) => x.kind === 'rules' || x.kind === 'person' && x.id !== 'missing' || x.final));
      const at = groupStart(rest, to);
      edit([...rest.slice(0, at), { ...it, with: undefined }, ...rest.slice(at)]); show(it.id);
    }],
    ['Fix it', () => { const t = toolsOf(route, flow).map((x) => toolById(x.tool)!).find((x) => stateOf(x) !== 'on'); if (t?.app) setConnect(t.app); else if (t) turnOn(t.id); }],
  ];
  const rows = checks.map((c, k): CheckRow => (c[0] ? c : [false, c[1], <span key={k} className="flex flex-col items-end gap-2">{c[2]}<Button size="sm" onClick={fixes[k][1]}>{fixes[k][0]}</Button></span>]));
  const bad = checks.filter((c) => !c[0]).length;
  const rail = <span className="absolute inset-y-0 left-[30px] w-px bg-line2" />;
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{route.length < 2 ? 'Add the first step' : `${route.length} steps, the same way every time`}</h1>
        <div className="mt-2 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2"><p className="min-w-0 flex-1 basis-60 text-ink3">{route.length < 2 ? 'What happens once it has started?' : shapeOf(route) ? `${shapeOf(route)}.` : 'One after another. Select a step to run it beside another.'}</p>{route.length > 1 && <Segmented size="sm" label="Show the route as" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'map', label: 'Map' }]} />}<Button size="sm" icon={Undo2} disabled={!undo} onClick={undo} className="h-8">Undo</Button></div>
        {view === 'map' && route.length > 1 ? <div className="rounded-2xl bg-canvas px-4 pt-5 pb-4"><RouteMap route={route} flow={flow} max={540} sel={s.id} onSel={show} /><RouteKey route={route} /></div> : <>
        <ol aria-label="Route">
          {groupsOf(route).map((g, k, all) => {
            const n = route.indexOf(g[g.length - 1]), last = k === all.length - 1, x = g[0], only = g.length === 1 && x.when !== undefined;
            return (
              <li key={x.id}>
                {g.length > 1 ? (
                  <div className="rounded-xl border border-line bg-canvas p-2">
                    <p className="flex items-center gap-2 px-2 pt-0.5 pb-2 text-sm font-medium text-info"><Columns2 size={14} />At the same time</p>
                    <div className={cx('grid gap-2 @max-[720px]/app:grid-cols-1', g.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>{g.map((y) => <StepCard key={y.id} s={y} route={route} flow={flow} on={y.id === s.id} onClick={() => show(y.id)} tall />)}</div>
                  </div>
                ) : (
                  <div className="relative">
                    {only && <>{!last ? rail : <span className="absolute top-0 left-[30px] h-1/2 w-px bg-line2" />}<span className="absolute top-1/2 left-[30px] h-px w-7 bg-line2" /></>}
                    <div className={cx('relative', only && 'ml-14')}><StepCard s={x} route={route} flow={flow} on={x.id === s.id} onClick={() => show(x.id)} /></div>
                  </div>
                )}
                {adding === n + 1 ? (
                  <div className="relative py-2">
                    {rail}
                    <div className="relative rounded-xl border border-brand bg-surface p-2">
                      <div className="flex items-center justify-between px-2 pb-1"><span className="font-medium">What comes next?</span><button type="button" aria-label="Close" onClick={() => setAdding(null)} className="grid size-7 place-items-center rounded-lg text-ink3 hover:bg-canvas"><X size={16} /></button></div>
                      <div className="grid grid-cols-2 gap-1 @max-[720px]/app:grid-cols-1">{(Object.keys(NEW_STEP) as Addable[]).map((kind) => {
                        const { icon: Icon, tint, name } = KIND[kind], { hint, ...rest } = NEW_STEP[kind];
                        return <button key={kind} type="button" onClick={() => insert(n + 1, { kind, ...rest })} className="flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-sunken"><span className={cx('grid size-8 shrink-0 place-items-center rounded-lg', tint)}><Icon size={16} /></span><span><span className="block font-medium">{name}</span><span className="block text-sm text-ink3">{hint}</span></span></button>;
                      })}</div>
                    </div>
                  </div>
                ) : (
                  <div className="relative h-7">
                    {!last && rail}
                    <button type="button" aria-label={`Add a step after “${route[n].title}”`} title="Add a step" onClick={() => setAdding(n + 1)} className="absolute top-1 left-5 grid size-[21px] place-items-center rounded-full border border-line2 bg-surface text-ink3 hover:border-brand hover:bg-brand hover:text-white"><Plus size={12} /></button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        </>}
        <TellAura flow={flow} route={route} early={early} insert={insert} remove={(x) => edit(without(route, x.id))} />
      </div>
      <div className="sticky top-6 self-start @max-[1180px]/app:static">
        <Panel ref={panel} className="scroll-mt-4 rounded-2xl px-6 pt-5 pb-6">
          <div className="flex items-center gap-3">
            <Mark s={s} f={flow} size={40} />
            <span className="min-w-0 flex-1"><span className="block text-sm text-ink3">Step {i + 1} of {route.length}, {KIND[s.kind].name.toLowerCase()}</span><span className="block text-lg leading-6 font-semibold">{s.title}</span></span>
          </div>
          {s.kind === 'agent' && !s.by && flow.needs
            ? <Missing needs={flow.needs} role={flow.person.role} onAgent={() => set({ by: 'new' })} onPerson={() => set({ kind: 'person', by: flow.person.role })} />
            : <StepForm key={s.id} s={s} i={i} route={route} flow={flow} set={set} />}
          {i > 0 && <div className="mt-6 flex items-center gap-2 border-t border-line pt-4"><Button size="sm" icon={ArrowUp} disabled={!moved(route, s.id, -1)} onClick={() => move(-1)}>Earlier</Button><Button size="sm" icon={ArrowDown} disabled={!moved(route, s.id, 1)} onClick={() => move(1)}>Later</Button><Button size="sm" variant="ghost" icon={Trash2} className="ml-auto" onClick={remove}>Remove</Button></div>}
        </Panel>
        <section id="route-checks" aria-label="Aura checks the route" className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Sparkles size={16} className="text-brandink" />{bad > 1 ? `${bad} things to fix first` : bad ? 'One thing to fix first' : 'This route is safe to test'}</h2>
          <Checks rows={rows} />
        </section>
        <Uses route={route} flow={flow} show={show} connect={setConnect} />
      </div>
      {connect && <ConnectDialog app={connect} onClose={() => setConnect(undefined)} />}
    </div>
  );
}

function StepCard({ s, route, flow, on, onClick, tall }: { s: FlowStep; route: FlowStep[]; flow: FlowIdea; on: boolean; onClick: () => void; tall?: boolean }) {
  const i = route.indexOf(s), back = backTo(route, i), todo = unset(s);
  const next = route.findIndex((x, k) => k > i && !x.with) + 1;
  const badge = todo && <Badge tone="never">{s.kind === 'agent' && !s.by ? 'No agent yet' : s.kind === 'tool' && !s.tool ? 'No tool yet' : 'Not set up'}</Badge>;
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx('flex h-full w-full rounded-xl border bg-card py-2.5 pr-4 pl-3 text-left', tall ? 'flex-col items-start gap-2 @max-[720px]/app:flex-row @max-[720px]/app:gap-3' : 'items-center gap-3', on ? 'border-brand ring-3 ring-brand/15' : 'border-line hover:border-line2')}>
      <Mark s={s} f={flow} size={tall ? 30 : 36} />
      <span className="min-w-0 flex-1">
        {s.when !== undefined && <span className="block text-sm font-medium text-info">If {when(s.when)}{next > 0 && back < 0 && !tall && <span className="font-normal text-ink3">. If not, on to step {next}</span>}</span>}
        <span className="block font-medium"><span className="num mr-2 font-normal text-ink3">{i + 1}</span>{s.title}</span>
        <span className="block text-sm text-ink3">{s.does}</span>
        {s.added && <span className="mt-0.5 flex items-start gap-1.5 text-sm text-ink2"><Plus size={14} className="mt-0.5 shrink-0 text-allow" />{s.added}</span>}
        {back > 0 && <span className="mt-0.5 flex items-center gap-1.5 text-sm text-ink2"><CornerLeftUp size={14} className="shrink-0 text-info" />Then back to step {back + 1}</span>}
        {s.stop && <span className="mt-0.5 flex items-start gap-1.5 text-sm text-ink2"><CircleStop size={14} className="mt-0.5 shrink-0 text-never" />{s.stop}</span>}
      </span>
      {tall ? badge : <span className={cx('max-w-[140px] shrink-0 text-right text-sm text-ink2', !todo && '@max-[720px]/app:hidden')}>{badge || (s.kind === 'trigger' ? 'Start' : doer(s, flow))}</span>}
    </button>
  );
}

const field = 'mt-1 block w-full rounded-lg border border-line2 bg-surface px-3 text-base text-ink outline-none focus:border-brand';
function StepForm({ s, i, route, flow, set }: { s: FlowStep; i: number; route: FlowStep[]; flow: FlowIdea; set: (p: Partial<FlowStep>) => void }) {
  const mine = s.kind === 'agent' && s.by === 'new' ? flow.needs : undefined;
  const [picking, setPicking] = useState(false);
  const { stateOf } = useCatalog(), tool = toolById(s.tool), before = s.final ? [] : route.slice(1, groupStart(route, i)), back = backTo(route, i);
  const then = back > 0 ? s.back! : s.stop !== undefined ? 'stop' : 'on';
  const brings = s.kind === 'agent' ? toolsOf([s], flow).map((x) => toolById(x.tool)!) : [];
  const [label, options]: [string, string[][]] = s.kind === 'trigger' || s.kind === 'tool' ? ['', []]
    : s.kind === 'agent' ? ['Agent', [...(mine ? [['new', `${mine.name}, draft`]] : []), ...AGENTS.filter((a) => a.status !== 'draft').map((a) => [a.id, a.name])]]
    : [BY[s.kind][0], [...new Set([s.by, ...BY[s.kind][1]])].map((x) => [x, x])];
  return (
    <div className="mt-5 space-y-4">
      <label className="block text-sm text-ink3">Name<input autoFocus={Object.values(BLANK).includes(s.title)} onFocus={(e) => Object.values(BLANK).includes(s.title) && e.target.select()} value={s.title} onChange={(e) => set({ title: e.target.value })} className={cx(field, 'h-9')} /></label>
      <label className="block text-sm text-ink3">What happens<textarea rows={2} value={s.does} onChange={(e) => set({ does: e.target.value })} className={cx(field, 'resize-none py-2')} /></label>
      {s.kind !== 'trigger' && <>
        {s.kind === 'tool' ? <div><div className="mb-1 text-sm text-ink3">Tool</div>
          <button type="button" onClick={() => setPicking(true)} className={cx('flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left hover:bg-sunken', tool ? 'border-line2' : 'border-dashed border-brand')}>{tool ? <><ToolMark tool={tool} size={28} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{tool.name}</span><span className="block truncate text-sm text-ink3">{sourceOf(tool)}{stateOf(tool) !== 'on' && ', not connected yet'}</span></span></> : <span className="flex-1 font-medium text-brandink">Choose a tool</span>}<span className="text-sm font-medium text-brandink">{tool ? 'Change' : 'See all'}</span></button>
          <p className="mt-1.5 text-sm text-ink3">No model here. It does one exact thing.</p></div>
        : <label className="block text-sm text-ink3">{label}<select value={s.by} onChange={(e) => set({ by: e.target.value })} className={cx(field, 'h-9')}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>}
        {s.kind === 'agent' && s.by && <dl className="rounded-lg bg-canvas px-3 py-2 text-sm">{[['Model', s.by === 'new' ? 'Claude Opus 5.6' : agentById(s.by).model], ['Tools', brings.map((t) => t.name).join(', ')]].map(([k, v]) => <div key={k} className="grid grid-cols-[56px_1fr] py-0.5"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}</dl>}
        {i > 1 && <div><div className="mb-1 text-sm text-ink3">Starts</div>
          <Segmented size="sm" label="Starts" value={s.with ? 'with' : 'after'} onChange={(v) => set({ with: v === 'with' || undefined, ...(v === 'with' && back > 0 && back >= groupStart(route, i - 1) && { back: undefined }) })} options={[{ value: 'after', label: 'After the step before' }, { value: 'with', label: 'At the same time' }]} /></div>}
        <div><div className="mb-1 text-sm text-ink3">When</div>
          <Segmented size="sm" label="When" value={s.when === undefined ? 'every' : 'if'} onChange={(v) => set(v === 'every' ? { when: undefined, n: undefined, back: undefined } : { when: 'Over €10,000', n: 3 })} options={[{ value: 'every', label: 'Every time' }, { value: 'if', label: 'Only if' }]} />
          {s.when !== undefined && <input value={s.when} onChange={(e) => set({ when: e.target.value })} aria-label="Only if" className={cx(field, 'mt-2 h-9')} />}</div>
        <label className="block text-sm text-ink3">Then<select value={then} onChange={(e) => { const v = e.target.value; set(v === 'on' ? { back: undefined, stop: undefined } : v === 'stop' ? { back: undefined, stop: 'A bad result stops it here' } : { back: v, stop: undefined, ...(s.when === undefined && { when: 'Something is missing', n: 4 }) }); }} className={cx(field, 'h-9')}><option value="on">On to the next step</option>{before.map((x) => <option key={x.id} value={x.id}>Back to step {route.indexOf(x) + 1}, {low(x.title)}</option>)}<option value="stop">Can stop here</option></select></label>
        {then === 'stop' && <input value={s.stop} onChange={(e) => set({ stop: e.target.value })} aria-label="When it stops" className={cx(field, 'mt-2! h-9')} />}
        {back > 0 && <p className="text-sm text-ink3">At most 3 times. Then a person takes over.</p>}
      </>}
      {mine ? <>
        <dl className="border-t border-line">{[['May', mine.may], ['Never', mine.never]].map(([k, v]) => <div key={k} className="grid grid-cols-[64px_1fr] border-b border-line py-2"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="text-sm text-ink3">Tested and signed together with this SmartFlow. <Link to={`/agents/new/describe?job=${encodeURIComponent(mine.name)}`} className="font-medium text-brandink hover:underline">Set it up in full</Link></p>
      </> : s.kind === 'agent' && <p className="text-sm text-ink3">Its own mandate still counts here. <Link to={`/agents/${s.by}/mandate`} className="font-medium text-brandink hover:underline">See what it may do</Link></p>}
      {picking && <ToolPicker title="Which tool does this step use?" has={s.tool ? [s.tool] : []} onPick={(t) => set({ tool: t.id, by: sourceOf(t), ...(Object.values(BLANK).includes(s.title) && { title: t.name, does: t.does }) })} onClose={() => setPicking(false)} />}
    </div>
  );
}

/** Where the models and tools come from: agents bring theirs, a system step has one. */
function Uses({ route, flow, show, connect }: { route: FlowStep[]; flow: FlowIdea; show: (id: string) => void; connect: (app: string) => void }) {
  const { stateOf } = useCatalog();
  const all = toolsOf(route, flow), ids = [...new Set(all.map((x) => x.tool))];
  const agents = route.filter((s) => s.kind === 'agent' && s.by), modelOf = (s: FlowStep) => (s.by === 'new' ? 'Claude Opus 5.6' : agentById(s.by).model), models = [...new Set(agents.map(modelOf))];
  const users = (list: FlowStep[]) => <span className="flex shrink-0 gap-1">{list.slice(0, 4).map((s) => <button key={s.id} type="button" title={s.title} aria-label={`Show step: ${s.title}`} onClick={() => show(s.id)}><Mark s={s} f={flow} size={22} /></button>)}</span>;
  if (!ids.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">What it uses</h2>
      <p className="mb-3 text-ink3">Agents bring their own model and tools. Every other step has one tool or none.</p>
      <ul className="border-t border-line">
        {models.map((m) => <li key={m} className="flex min-h-[45px] items-center gap-3 border-b border-line py-2"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/7 text-ink2"><Cpu size={14} /></span><span className="min-w-0 flex-1">{m}</span>{users(agents.filter((s) => modelOf(s) === m))}</li>)}
        {ids.map((id) => { const t = toolById(id)!, st = stateOf(t); return <li key={id} className="flex min-h-[45px] items-center gap-3 border-b border-line py-2"><ToolMark tool={t} size={28} /><span className="min-w-0 flex-1 truncate">{t.name}<span className="ml-2 text-sm text-ink3">{sourceOf(t)}</span></span>{st !== 'on' && <Button size="sm" onClick={() => (t.app ? connect(t.app) : turnOn(t.id))}>{t.app ? 'Connect' : 'Switch on'}</Button>}{users(all.filter((x) => x.tool === id).map((x) => x.by))}</li>; })}
      </ul>
      <p className="mt-3 flex gap-4 text-sm"><Link to="/tool-gateway/catalog" className="font-medium text-brandink hover:underline">All tools</Link><Link to="/llm-gateway/models" className="font-medium text-brandink hover:underline">All models</Link></p>
    </section>
  );
}

function Missing({ needs, role, onAgent, onPerson }: { needs: NonNullable<FlowIdea['needs']>; role: string; onAgent: () => void; onPerson: () => void }) {
  return (
    <div className="mt-5">
      <p className="text-ink2">None of your agents does this yet. Aura can draft one for this step.</p>
      <div className="mt-3 rounded-xl border border-line px-4 py-3"><span className="flex items-center gap-3"><Seal name={needs.name} hue={needs.hue} size={32} /><b className="font-semibold">{needs.name}</b></span><dl className="mt-2">{[['May', needs.may], ['Never', needs.never]].map(([k, v]) => <div key={k} className="grid grid-cols-[56px_1fr] py-1"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}</dl></div>
      <div className="mt-4 flex flex-wrap gap-2"><Button variant="primary" onClick={onAgent}>Draft this agent</Button><Button onClick={onPerson}>Let a {low(role)} do it</Button></div>
    </div>
  );
}

function TellAura({ flow, route, early, insert, remove }: { flow: FlowIdea; route: FlowStep[]; early: number; insert: (at: number, ...x: NewStep[]) => void; remove: (s: FlowStep) => void }) {
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const said = (t: string, at: number) => setNote(route[at] ? `Added before “${route[at].title}”.` : `Added “${t}” at the end.`);
  const ideas: { say: string; at: number; step: NewStep }[] = route.length < 2 ? [] : [
    { say: 'Have a second person check the biggest ones', at: early, step: { kind: 'person', title: 'A second person checks', does: 'Never the person who decided', by: 'Team lead', when: flow.id === 'onboarding' ? 'High risk' : 'Over €10,000', n: 3 } as NewStep },
    { say: 'Confirm to the sender that it arrived', at: 1, step: { kind: 'tool', title: 'Say that it arrived', does: 'One short message with a case number', by: 'Outlook', tool: 'mail' } as NewStep },
  ].filter((x) => !route.some((s) => s.title === x.step.title));
  const add = (at: number, ...x: NewStep[]) => { insert(at, ...x); said(x[0].title, at); };
  const send = () => {
    const t = q.trim().replace(/[.!]+$/, '');
    if (!t) return;
    const hit = ideas.find((x) => x.say === t), gone = t.match(/^(?:remove|delete|drop|skip|take out)\s+(?:the\s+)?(.+)/i);
    if (hit) add(hit.at, hit.step);
    else if (gone) {
      const words = gone[1].toLowerCase().split(/\W+/).filter((w) => w.length > 3 && w !== 'step');
      const s = route.slice(1).find((x) => words.some((w) => `${x.title} ${x.by}`.toLowerCase().includes(w)));
      if (s) { remove(s); setNote(`Removed “${s.title}”. Undo brings it back.`); } else { setNote('No step has that name. Use a word from the step.'); return; }
    } else add(early, ...readSentence(t));
    setQ('');
  };
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 rounded-xl border border-line2 bg-card py-1.5 pr-1.5 pl-4 focus-within:border-brand"><Sparkles size={16} className="shrink-0 text-brandink" /><input value={q} onChange={(e) => { setQ(e.target.value); setNote(''); }} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Tell Aura what to add or remove" aria-label="Tell Aura what to add or remove" className="h-8 w-full min-w-0 bg-transparent outline-none placeholder:text-ink3" /><button type="button" aria-label="Send" onClick={send} className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><ArrowUp size={16} /></button></div>
      <p role="status" className={cx('text-sm text-ink2', note && 'mt-2')}>{note}</p>
      {ideas.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{ideas.map((x) => <button key={x.say} type="button" onClick={() => add(x.at, x.step)} className="min-h-8 rounded-lg border border-line px-3 text-left text-sm text-ink2 hover:border-line2">{x.say}</button>)}</div>}
      <p className="mt-6 text-sm text-ink3">Rather draw it? <Link to={`/smartflows/${flow.id}`} className="font-medium text-brandink hover:underline">Open it on the canvas</Link></p>
    </div>
  );
}

/* ── 3. Test ── */

/** How many of the test cases reach each step. A stop takes cases out for every step after it. */
function counts(route: FlowStep[], f: FlowIdea, fixed: boolean) {
  let left = CASES;
  return route.map((s) => { const n = Math.min(left, s.n === undefined ? left : s.n + (fixed && s.id === 'person' ? 1 : 0)); if (s.stop) left -= f.stopped; return n; });
}

function Test({ flow, route, edit, checks, fixed, tested, setTested, onBack }: { flow: FlowIdea; route: FlowStep[]; edit: Edit; checks: CheckRow[]; fixed: boolean; tested: string; setTested: (v: string) => void; onBack: () => void }) {
  const [pick, setPick] = useState(0);
  const bad = checks.filter((c) => !c[0]), now = JSON.stringify(route);
  // A changed route has no result yet, so it runs again by itself.
  const running = !bad.length && tested !== now;
  useEffect(() => { if (!running) return; const t = window.setTimeout(() => setTested(now), 1100); return () => window.clearTimeout(t); }, [running, now, setTested]);
  if (bad.length) return (
    <div className="mx-auto max-w-[620px] px-8 pt-20 text-center @max-[720px]/app:px-4"><h1 className="text-title font-semibold text-balance">The route is not ready to test</h1><p className="mt-2 text-ink2">{bad.map((c) => c[2]).join('. ')}.</p><Button variant="primary" className="mt-6" onClick={onBack}>Back to the route</Button></div>
  );
  const n = counts(route, flow, fixed);
  const stopped = route.some((s) => s.stop) ? flow.stopped : 0;
  const asked = Math.min(CASES - stopped, Math.max(0, ...route.map((s, i) => (s.kind === 'person' && s.id !== 'missing' ? n[i] : 0))));
  const alone = CASES - stopped - asked, right = CASES - (fixed ? 1 : 2);
  const sel = fixed ? 1 : pick, m = flow.misses[sel];
  const ends = ([['Finished without a person', alone, 'auth-alone'], ['A person decided', asked, 'auth-ask'], ['Stopped on the way', stopped, 'auth-never']] as [string, number, string][]).filter((x) => x[1] > 0);
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{running ? `Running ${CASES} past ${flow.noun}…` : `${right} of ${CASES} past ${flow.noun} ended the way your team decided`}</h1>
        <p className="mt-1 text-ink3">It passes at {NEEDS}, with no serious difference. Nothing is sent, paid or changed.</p>
        <div className="mt-6">
          <div className={cx(running && 'invisible')}>
            <div aria-hidden="true" className="flex gap-0.5">{ends.map(([t, x, c]) => <span key={t} className={cx(c, 'h-3 rounded-[3px]')} style={{ flexGrow: x, flexBasis: 0 }} />)}</div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">{ends.map(([t, x, c]) => <li key={t} className="flex items-center gap-2"><span className={cx(c, 'size-2.5 rounded-[3px]')} /><b className="num text-xl font-semibold">{x}</b><span className="text-sm text-ink2">{t}</span></li>)}</ul>
          </div>
          <Section title={`How many ${flow.noun} took each step`} className="mt-9">
            <ol className="border-t border-line">{route.map((s, i) => (
              <li key={s.id} className="flex min-h-[45px] items-center gap-3 border-b border-line py-2">
                <Mark s={s} f={flow} size={28} />
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1"><span className="min-w-0 truncate">{s.title}</span>{s.added && <Badge tone="allow">1 new rule</Badge>}{!running && s.id === m.at && <Badge tone={sel === 0 ? 'never' : 'neutral'}>Differs here</Badge>}</span>
                <span aria-hidden="true" className="h-2 w-[150px] rounded-full bg-canvas @max-[720px]/app:w-16"><span className="block h-full rounded-full bg-s1 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: running ? 0 : `${(n[i] / CASES) * 100}%` }} /></span>
                <span className={cx('num w-7 text-right font-medium', running && 'invisible')}>{n[i]}</span>
              </li>
            ))}</ol>
          </Section>
        </div>
      </div>
      <Panel className="h-fit rounded-2xl px-6 pt-5 pb-6">
        {running ? <div role="status"><h2 className="flex items-center gap-2 text-xl font-semibold"><RefreshCw size={16} className="animate-spin text-brandink motion-reduce:animate-none" />Comparing</h2><p className="mt-2 text-ink2">Each result is held against what your team decided at the time.</p></div> : <>
          <h2 className="text-xl font-semibold">{fixed ? 'One ended differently' : 'Two ended differently'}</h2>
          {!fixed && <div className="mt-3"><Segmented size="sm" label="Case" value={String(sel)} onChange={(v) => setPick(Number(v))} options={flow.misses.map((x, i) => ({ value: String(i), label: x.who.split(',')[0] }))} /></div>}
          <div className="mt-5 flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">{m.who}</h3><Badge tone={sel === 0 ? 'never' : 'neutral'}>{sel === 0 ? 'Serious' : 'Not serious'}</Badge></div>
          <dl className="mt-2 grid grid-cols-2 gap-x-6"><div><dt className="text-sm text-ink3">Your team</dt><dd className="font-medium">{m.want}</dd></div><div><dt className="text-sm text-ink3">The SmartFlow</dt><dd className="font-medium">{m.got}</dd></div></dl>
          <p className="mt-3 text-ink2">{m.why}</p>
          {sel === 0 ? (
            <div className="mt-5 border-t border-line pt-5">
              <p className="flex items-center gap-2 font-medium"><Sparkles size={16} className="text-brandink" />Aura would add one rule</p>
              <p className="mt-2 flex gap-3 rounded-lg bg-allowwash px-4 py-2"><span className="font-semibold text-allow" aria-label="Added">+</span>{flow.rule}</p>
              <Button variant="primary" className="mt-4 w-full" icon={RefreshCw} onClick={() => edit(withRule(flow, route))}>Add it and test again</Button>
              <Button className="mt-2 w-full" onClick={onBack}>Change the route myself</Button>
            </div>
          ) : <p className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-ink2"><Check size={16} className="shrink-0 text-allow" />{fixed ? 'Nothing holds you back. You can go live.' : 'This one does not hold you back.'}</p>}
        </>}
      </Panel>
    </div>
  );
}

/* ── 4. Go live ── */

function Launch({ flow, route, safe, passed, go }: { flow: FlowIdea; route: FlowStep[]; safe: boolean; passed: boolean; go: (i: number) => void }) {
  const [sent, setSent] = useState(false);
  const agents = route.filter((s) => s.kind === 'agent' && s.by);
  const link = (i: number, t: ReactNode) => <button type="button" onClick={() => go(i)} className="font-medium text-brandink hover:underline">{t}</button>;
  const rows: CheckRow[] = [
    [safe, 'The route is complete and safe', safe ? `${route.length} steps` : link(1, 'Fix the route')],
    [passed, 'It passed the test', passed ? `${CASES - 1} of ${CASES}, needs ${NEEDS}` : link(2, safe ? 'Finish the test' : 'Fix the route first')],
    [true, 'Every agent keeps its own limits', count(new Set(agents.map((s) => s.by)).size, 'agent')],
    [true, 'The bank’s guardrails apply', '5 guardrails'],
  ];
  const ready = rows.every((r) => r[0]), one = flow.noun.replace(/s$/, '');
  return (
    <div className={TWO_COLS}>
      <div>
        <h1 className="text-title font-semibold text-balance">{ready ? 'Ready. Two people have to sign.' : 'Something is left before you can ask for signatures'}</h1>
        <div className="mt-5"><Checks rows={rows} /></div>
        {agents.length > 0 && <Section title="The agents in it" className="mt-10">
          <ul className="border-t border-line">{agents.map((s) => <li key={s.id} className="flex items-center gap-3 border-b border-line py-3"><Mark s={s} f={flow} size={30} /><span className="min-w-0 flex-1"><span className="block font-medium">{doer(s, flow)}</span><span className="block text-sm text-ink3">{s.title}</span></span>{s.by === 'new' ? <Badge tone="info">Goes live with it</Badge> : <span className="num text-sm text-ink3">Live, {agentById(s.by).version}</span>}</li>)}</ul>
          <p className="mt-3 text-sm text-ink3">It keeps these versions. When an agent changes, you test the route again before it moves to the new one.</p>
        </Section>}
      </div>
      <StartPlan sent={sent} signers={[flow.signer, ['Anders Rehn', 'Risk']]} steps={[
        ['Two people sign', sent ? 'Sent just now. You will hear in your inbox.' : 'Never the person who built it'],
        ['Runs beside your team for 3 days', 'It changes nothing. You compare its results with theirs.'],
        [`Takes 1 ${one} in 10`, 'For a week, or until you say so'],
        [`Takes every ${one}`, `You can pause it at any time. Open ${flow.noun} finish on the version they started with.`],
      ]}>
        {sent ? <div className="flex flex-wrap gap-2"><LinkButton to="/smartflows">Back to SmartFlows</LinkButton><Button variant="ghost" onClick={() => setSent(false)}>Take it back</Button></div> : <Button variant="primary" disabled={!ready} onClick={() => setSent(true)} className="w-full">Send to two people</Button>}
      </StartPlan>
    </div>
  );
}
