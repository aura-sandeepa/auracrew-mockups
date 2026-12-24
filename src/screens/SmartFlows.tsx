import { useState, type PointerEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bot, Check, CircleStop, Diamond, Hand, Hourglass, Play, Plus, Rocket, Table2, UserRound, Wrench, Zap, type LucideIcon } from 'lucide-react';
import { agentById } from '../data';
import { Badge, Button, cx, LinkButton, MandateStrip, Page, Person, SearchField, Segmented, Table, Tabs, Toggle, useToggle, type Tone } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { BoneTable, Notice, useScreenState, withoutCounts } from '../ui/states';
import { SmartFlowsEmpty } from './Empty';

const FLOWS: { id: string; name: string; does: string; agents: string[]; state: string; tone: Tone; runs: number; ask: string; owner: string; updated: string }[] = [
  { id: 'sme-credit', name: 'SME credit decision', does: 'From application to signed offer', agents: ['credit-memo', 'document-reader', 'registry-lookup', 'screening'], state: 'Live', tone: 'allow', runs: 398, ask: '19%', owner: 'Jonas Feld', updated: '16 Dec 2026, 14:31' },
  { id: 'aml-alert', name: 'Transaction alert', does: 'From alert to closed or reported', agents: ['aml-triage', 'registry-lookup', 'screening'], state: 'Live', tone: 'allow', runs: 3284, ask: '6%', owner: 'Elin Strand', updated: '8 Dec 2026, 10:02' },
  { id: 'kyc', name: 'Periodic KYC refresh', does: 'Keeps business files current', agents: ['kyc-refresh', 'document-reader', 'registry-lookup', 'screening'], state: 'Live', tone: 'allow', runs: 1906, ask: '11%', owner: 'Elin Strand', updated: '15 Dec 2026, 16:58' },
  { id: 'repair', name: 'Payment repair', does: 'Fixes and resubmits rejected payments', agents: ['payment-repair'], state: 'Live', tone: 'allow', runs: 2741, ask: '8%', owner: 'Tove Lindahl', updated: '12 Dec 2026, 10:20' },
  { id: 'dispute', name: 'Card dispute', does: 'From claim to scheme answer', agents: ['disputes', 'document-reader'], state: 'In review', tone: 'info', runs: 1188, ask: '14%', owner: 'Marek Olin', updated: '17 Dec 2026, 08:40' },
  { id: 'arrears', name: 'Early arrears', does: 'Contacts customers and agrees a plan', agents: ['collections'], state: 'Paused', tone: 'never', runs: 640, ask: '22%', owner: 'Sofia Brandt', updated: '17 Dec 2026, 08:15' },
];

const RIGHT = [4, 5], WIDE = [2, 4, 5, 6, 7];
const HEAD = ['SmartFlow', 'Agents', 'State', 'Runs, 30 days', 'Asked a person', 'Owner', 'Updated'], COLS = ['27%', '15%', '11%', '11%', '12%', '10%', '14%'];

export function SmartFlowsScreen() {
  const { state } = useScreenState();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const want: Record<string, string> = { live: 'Live', review: 'In review', paused: 'Paused' };
  const rows = FLOWS.filter((f) => (tab === 'all' || f.state === want[tab]) && f.name.toLowerCase().includes(q.toLowerCase()));
  if (state === 'empty') return <SmartFlowsEmpty />;
  return (
    <Page title="SmartFlows" sub="Fixed routes for work that has to happen the same way every time. Agents do the thinking, rules and people make the decisions."
      actions={<><Link to="/new" className="mr-2 font-medium text-brandink hover:underline">Agent or SmartFlow?</Link><SearchField placeholder="Search SmartFlows" value={q} onChange={setQ} className="w-60" />{state === 'error' ? <Button variant="primary" icon={Plus} disabled>New SmartFlow</Button> : <LinkButton to="/smartflows/new/describe" variant="primary" icon={Plus}>New SmartFlow</LinkButton>}</>}
      tabs={<Tabs value={tab} onChange={setTab} items={withoutCounts([{ id: 'all', label: 'All', count: 6 }, { id: 'live', label: 'Live', count: 4 }, { id: 'review', label: 'In review', count: 1 }, { id: 'paused', label: 'Paused', count: 1 }], state === 'loading')} />}>
      {state === 'error' && <Notice tone="offline" title="You are offline.">This list was saved at 09:38. You can read it, and make changes when you are back. SmartFlows keep running without you.</Notice>}
      {state === 'loading' ? <BoneTable what="SmartFlows" head={HEAD} cols={COLS} rows={6} lead="two" right={RIGHT} wide={WIDE} /> : <Table head={HEAD} cols={COLS} right={RIGHT} wide={WIDE}>
        {rows.map((f) => (
          <tr key={f.id} className="hover:bg-sunken">
            <td><Link to={`/smartflows/${f.id}`} className="font-medium hover:text-brandink">{f.name}<span className="block text-sm font-normal text-ink3">{f.does}</span></Link></td>
            <td><span className="flex -space-x-1.5">{f.agents.map((id) => <span key={id} title={agentById(id).name} className="rounded-full ring-2 ring-surface"><Seal name={agentById(id).name} hue={agentById(id).hue} size={26} /></span>)}</span></td>
            <td><Badge tone={f.tone}>{f.state}</Badge></td>
            <td className="num">{f.runs.toLocaleString('en')}</td>
            <td className="num">{f.ask}</td>
            <td><Person name={f.owner} /></td>
            <td className="num text-sm text-ink3">{f.updated}</td>
          </tr>
        ))}
      </Table>}
    </Page>
  );
}

type Kind = 'trigger' | 'agent' | 'rules' | 'gate' | 'person' | 'tool' | 'wait' | 'end';
interface Node { id: string; kind: Kind; title: string; sub: string; x: number; y: number; agent?: string; at: number; took: string; out: string }
const W = 232, H = 66;
const NODES: Node[] = [
  { id: 'start', kind: 'trigger', title: 'Application arrives', sub: 'Business portal', x: 336, y: 26, at: 1, took: '0 s', out: 'Fjordline Seafood AS asks for €480,000 to buy stock.' },
  { id: 'lead', kind: 'agent', agent: 'credit-memo', title: 'Credit Memo', sub: 'Plans and leads', x: 336, y: 134, at: 2, took: '2 min 51 s', out: 'Split into three checks. Needs accounts, owners and screening.' },
  { id: 'docs', kind: 'agent', agent: 'document-reader', title: 'Document Reader', sub: 'Reads the accounts', x: 42, y: 256, at: 3, took: '9 min 04 s', out: '212 fields from 4 documents. All matched to a page.' },
  { id: 'reg', kind: 'agent', agent: 'registry-lookup', title: 'Registry Lookup', sub: 'Finds the owners', x: 336, y: 256, at: 3, took: '3 min 48 s', out: '4 owners and 3 directors. No open filings.' },
  { id: 'screen', kind: 'agent', agent: 'screening', title: 'Sanctions Screening', sub: 'Checks everyone found', x: 630, y: 256, at: 4, took: '2 min 40 s', out: '7 people checked. No matches.' },
  { id: 'policy', kind: 'rules', title: 'Credit policy test', sub: '14 rules, first match wins', x: 336, y: 378, at: 5, took: '1 s', out: '13 rules passed. Customer concentration needs a note.' },
  { id: 'stop', kind: 'end', title: 'Refer to compliance', sub: 'On a screening match', x: 630, y: 378, at: 99, took: 'Not used', out: 'Skipped. There was no match.' },
  { id: 'gate', kind: 'gate', title: 'Over €250,000?', sub: 'Limit in the mandate', x: 336, y: 494, at: 6, took: '0 s', out: 'Yes. €480,000 is over the limit.' },
  { id: 'officer', kind: 'person', title: 'Credit officer signs', sub: 'Within 1 working day', x: 42, y: 606, at: 7, took: '4 min so far', out: 'Waiting for Elin Strand. Due today at 16:00.' },
  { id: 'offer', kind: 'tool', title: 'Create facility offer', sub: 'Core Banking', x: 336, y: 700, at: 8, took: 'Not started', out: 'Runs once the credit officer signs.' },
];
interface Edge { from: string; to: string; label?: string; alt?: boolean }
const EDGES: Edge[] = [
  { from: 'start', to: 'lead' }, { from: 'lead', to: 'docs' }, { from: 'lead', to: 'reg' }, { from: 'reg', to: 'screen', label: 'People' },
  { from: 'docs', to: 'policy' }, { from: 'reg', to: 'policy' }, { from: 'screen', to: 'policy', label: 'Clear' }, { from: 'screen', to: 'stop', label: 'Match', alt: true },
  { from: 'policy', to: 'gate' }, { from: 'gate', to: 'officer', label: 'Yes' }, { from: 'gate', to: 'offer', label: 'No', alt: true }, { from: 'officer', to: 'offer' },
];
export const KIND: Record<Kind, { icon: LucideIcon; tint: string; name: string }> = {
  trigger: { icon: Zap, tint: 'bg-canvas text-ink2', name: 'Trigger' },
  agent: { icon: Bot, tint: 'bg-brandwash text-brandink', name: 'Agent' },
  rules: { icon: Table2, tint: 'bg-infowash text-info', name: 'Decision table' },
  gate: { icon: Diamond, tint: 'bg-infowash text-info', name: 'Branch' },
  person: { icon: UserRound, tint: 'bg-askwash text-ask', name: 'Person' },
  tool: { icon: Wrench, tint: 'bg-allowwash text-allow', name: 'Tool' },
  wait: { icon: Hourglass, tint: 'bg-canvas text-ink2', name: 'Wait' },
  end: { icon: CircleStop, tint: 'bg-neverwash text-never', name: 'Stop' },
};

function edgePath(a: { x: number; y: number }, b: { x: number; y: number }) {
  if (Math.abs(a.y - b.y) < H) { // side by side
    const l = a.x < b.x, x1 = l ? a.x + W : a.x, x2 = l ? b.x : b.x + W, y1 = a.y + H / 2, y2 = b.y + H / 2;
    return { d: `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
  }
  const x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y, k = Math.max(24, (y2 - y1) / 2);
  return { d: `M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}

export function Studio() {
  const [params, setParams] = useSearchParams();
  const run = params.has('run');
  const [pos, setPos] = useState(() => Object.fromEntries(NODES.map((n) => [n.id, { x: n.x, y: n.y }])));
  const [sel, setSel] = useState(run ? 'officer' : 'gate');
  const [step, setStep] = useState(7);
  const [grab, setGrab] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [added, setAdded] = useState<{ nodes: Node[]; edges: Edge[] }>({ nodes: [], edges: [] });
  const nodes = run ? NODES : [...NODES, ...added.nodes], edges = run ? EDGES : [...EDGES, ...added.edges];
  const node = nodes.find((n) => n.id === sel)!;
  /** A new step joins the selected one, in the nearest free place below it. */
  const add = (kind: Kind) => {
    const from = pos[sel], id = `new-${added.nodes.length + 1}`, far = (p: { x: number; y: number }) => Math.hypot(p.x - from.x, p.y - from.y);
    const free = [...Array(16).keys()].flatMap((r) => [42, 336, 630].map((x) => ({ x, y: 26 + r * 96 }))).filter((p) => p.y > from.y && !Object.values(pos).some((o) => Math.abs(o.x - p.x) < W + 12 && Math.abs(o.y - p.y) < H + 12));
    const at = free.sort((a, b) => far(a) - far(b))[0] ?? { x: from.x + 24, y: from.y + H / 2 };
    setPos({ ...pos, [id]: at });
    setAdded({ nodes: [...added.nodes, { id, kind, title: kind === 'agent' ? 'Covenant Watch' : `New ${KIND[kind].name.toLowerCase()}`, sub: 'Not set up yet', ...at, agent: kind === 'agent' ? 'covenant-watch' : undefined, at: 0, took: '', out: 'Nothing yet' }], edges: [...added.edges, { from: sel, to: id }] });
    setSel(id);
  };
  const state = (n: Node) => (!run ? 'design' : n.at === 99 || n.at > step ? 'todo' : n.at < step ? 'done' : 'now');

  const onMove = (e: PointerEvent) => { if (grab) setPos((p) => ({ ...p, [grab.id]: { x: e.clientX - grab.dx, y: e.clientY - grab.dy } })); };

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-5 @max-[720px]/app:gap-2 @max-[720px]/app:px-3">
        <Link to="/smartflows" aria-label="Back to SmartFlows" className="grid size-8 place-items-center rounded-lg text-ink3 hover:bg-canvas"><ArrowLeft size={16} /></Link>
        <h1 className="truncate text-lg font-semibold @max-[720px]/app:sr-only">SME credit decision</h1>
        <Badge tone={run ? 'ask' : 'neutral'} className="@max-[720px]/app:hidden">{run ? 'Waiting for a person' : 'v15 draft'}</Badge>
        <div className="mx-auto"><Segmented size="sm" label="Mode" value={run ? 'run' : 'design'} onChange={(v) => { setParams(v === 'run' ? { run: '1' } : {}); setSel(v === 'run' ? 'officer' : 'gate'); }} options={[{ value: 'design', label: 'Design' }, { value: 'run', label: 'Runs' }]} /></div>
        {run ? <Link to="/tasks/fjordline" className="font-medium text-brandink hover:underline">Open the task</Link> : <><Button size="sm" icon={Play} className="@max-[720px]/app:hidden">Test</Button><Button size="sm" variant="primary" icon={Rocket}>Send for review</Button></>}
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <div className="dots scroll absolute inset-0 bg-sunken dark:bg-canvas" onPointerMove={onMove} onPointerUp={() => setGrab(null)}>
            <div className="relative mx-auto w-[904px]" style={{ height: Math.max(790, ...nodes.map((n) => pos[n.id].y + H + 24)) }}>
              <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
                {edges.map((e) => {
                  const { d } = edgePath(pos[e.from], pos[e.to]);
                  const to = nodes.find((n) => n.id === e.to)!, live = run && state(to) === 'now', passed = run && !e.alt && state(to) === 'done';
                  return <path key={e.from + e.to} d={d} fill="none" strokeWidth={live || passed ? 2 : 1.5} className={live ? 'edge-live' : undefined} stroke={live ? 'var(--ask)' : passed ? 'var(--allow)' : 'var(--line2)'} />;
                })}
              </svg>
              {EDGES.filter((e) => e.label).map((e) => {
                const { mx, my } = edgePath(pos[e.from], pos[e.to]);
                return <span key={e.from + e.to} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-sunken px-1.5 text-xs font-medium text-ink2" style={{ left: mx, top: my }}>{e.label}</span>;
              })}
              {nodes.map((n) => {
                const k = KIND[n.kind], st = state(n), a = n.agent ? agentById(n.agent) : null;
                return (
                  <button key={n.id} type="button" aria-pressed={sel === n.id}
                    onPointerDown={(e) => { setSel(n.id); setGrab({ id: n.id, dx: e.clientX - pos[n.id].x, dy: e.clientY - pos[n.id].y }); }}
                    className={cx('absolute flex touch-none items-center gap-3 rounded-xl border bg-surface px-3 text-left shadow-[0_1px_3px_rgb(24_28_37/0.08)]',
                      sel === n.id ? 'border-brand ring-3 ring-brand/20' : st === 'now' ? 'border-ask' : 'border-line2', st === 'todo' && 'opacity-55')}
                    style={{ left: pos[n.id].x, top: pos[n.id].y, width: W, height: H }}>
                    {a ? <Seal name={a.name} hue={a.hue} size={36} /> : <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg', k.tint)}><k.icon size={16} /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{n.title}</span>
                      <span className="num block truncate text-sm text-ink3">{run && st !== 'todo' ? n.took : n.sub}</span>
                      {a && !run && <span className="mt-1 block"><MandateStrip mandate={a.mandate} height={4} /></span>}
                    </span>
                    {st === 'done' && <Check size={16} className="shrink-0 text-allow" aria-label="Done" />}
                    {st === 'now' && <Hand size={16} className="shrink-0 text-ask" aria-label="Current step" />}
                  </button>
                );
              })}
            </div>
          </div>
          {!run && (
            <div className="absolute top-2 left-2 flex flex-col rounded-xl border border-line bg-surface p-1 shadow-pop" role="toolbar" aria-label="Add a step">
              {(Object.keys(KIND) as Kind[]).filter((k) => k !== 'trigger').map((k) => { const { icon: Icon, name } = KIND[k]; return <button key={k} type="button" title={`Add: ${name}`} aria-label={`Add: ${name}`} onClick={() => add(k)} className="grid size-8 place-items-center rounded-lg text-ink2 hover:bg-canvas hover:text-ink"><Icon size={16} /></button>; })}
            </div>
          )}
          {run && (
            <div className="absolute inset-x-6 bottom-4 flex items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3 shadow-pop">
              <span className="font-medium whitespace-nowrap">Replay</span>
              <input type="range" min={1} max={7} value={step} onChange={(e) => { const s = Number(e.target.value); setStep(s); setSel(NODES.find((n) => n.at === s)!.id); }} aria-label="Step in the run" className="w-full accent-[var(--brand)]" />
              <span className="num text-sm whitespace-nowrap text-ink3">Step {step} of 8, {['09:12', '09:12', '09:15', '09:19', '09:35', '09:36', '09:36'][step - 1]}</span>
            </div>
          )}
        </div>
        <aside className="scroll w-[312px] shrink-0 border-l border-line @max-[1000px]/app:hidden">{run ? <RunSide node={node} step={step} /> : <DesignSide key={node.id} node={node} />}</aside>
      </div>
    </div>
  );
}

function SideHead({ node }: { node: Node }) {
  const a = node.agent ? agentById(node.agent) : null, k = KIND[node.kind];
  return (
    <div className="flex items-center gap-3 border-b border-line px-5 py-4">
      {a ? <Seal name={a.name} hue={a.hue} size={40} /> : <span className={cx('grid size-10 place-items-center rounded-lg', k.tint)}><k.icon size={20} /></span>}
      <span><span className="block font-semibold">{node.title}</span><span className="block text-sm text-ink3">{k.name}</span></span>
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><div className="mb-1.5 text-sm text-ink3">{label}</div>{children}</div>;
}
const box = 'rounded-lg border border-line2 bg-surface px-3 py-2';

function DesignSide({ node }: { node: Node }) {
  const parallel = useToggle(true), four = useToggle(true);
  const a = node.agent ? agentById(node.agent) : null;
  return (
    <>
      <SideHead node={node} />
      <div className="space-y-5 px-5 py-5">
        {a ? (
          <>
            <Field label="Mandate, set on the agent"><MandateStrip mandate={a.mandate} legend height={8} /></Field>
            <Field label="Gets"><div className={box}>Application, uploaded documents</div></Field>
            <Field label="Hands on"><div className={box}>{node.out.split('.')[0]}</div></Field>
            <Field label="Version"><div className={box}>{a.version}, pinned</div></Field>
            <div className="flex items-center justify-between"><span>Run beside other checks</span><Toggle {...parallel} label="Run beside other checks" /></div>
            <Field label="If it fails twice"><div className={box}>Ask {a.owner}</div></Field>
          </>
        ) : node.kind === 'gate' ? (
          <>
            <Field label="Question"><div className={box}>Is the amount more than the mandate allows?</div></Field>
            <Field label="Compares"><div className="num flex items-center gap-2"><span className={box}>Amount</span><span className="text-ink3">is over</span><span className={box}>€250,000</span></div></Field>
            <p className="text-sm text-ink3">The limit comes from Credit Memo’s mandate. Change it there and every SmartFlow follows.</p>
            <Field label="Last 30 days"><div className="num space-y-1.5"><Split label="Yes, a person signs" n={76} of={398} /><Split label="No, goes straight on" n={322} of={398} /></div></Field>
          </>
        ) : node.kind === 'person' ? (
          <>
            <Field label="Who"><div className={box}>Anyone with the Credit officer role</div></Field>
            <Field label="Within"><div className={box}>1 working day, then Head of Credit</div></Field>
            <div className="flex items-center justify-between"><span>Not the person who asked</span><Toggle {...four} label="Not the person who asked" /></div>
            <Field label="Sees"><div className={box}>Memo, exact offer, failed tests</div></Field>
          </>
        ) : (
          <>
            <Field label="What it does"><div className={box}>{node.sub}</div></Field>
            <Field label="Result"><div className={box}>{node.out}</div></Field>
          </>
        )}
      </div>
    </>
  );
}
function Split({ label, n, of }: { label: string; n: number; of: number }) {
  return <div><div className="flex justify-between"><span>{label}</span><span className="text-ink2">{n}</span></div><div className="mt-1 h-1.5 rounded-full bg-canvas"><div className="h-full rounded-full bg-s1" style={{ width: `${(n / of) * 100}%` }} /></div></div>;
}

function RunSide({ node, step }: { node: Node; step: number }) {
  const waiting = node.id === 'officer' && step === 7;
  return (
    <>
      <SideHead node={node} />
      <div className="space-y-5 px-5 py-5">
        <Field label="Result"><p className="font-medium text-pretty">{node.out}</p></Field>
        <Field label="Time taken"><p className="num">{node.took}</p></Field>
        {node.agent && <Field label="Checked against its mandate"><p className="flex items-center gap-2"><Check size={16} className="text-allow" />Every call was allowed</p></Field>}
        {waiting && <LinkButton to="/inbox?item=offer" variant="primary">Review and sign</LinkButton>}
        <div className="border-t border-line pt-5">
          <div className="mb-2 text-sm text-ink3">Other recent runs</div>
          <ul className="num space-y-3">{[['Lofoten Kelp', 'Offer sent', 'allow'], ['Brattvik Marine', 'Offer sent', 'allow'], ['Nordlys Bygg', 'Referred', 'never']].map(([n, s, t]) => <li key={n} className="flex items-center justify-between"><span>{n}</span><Badge tone={t as Tone}>{s}</Badge></li>)}</ul>
        </div>
      </div>
    </>
  );
}
