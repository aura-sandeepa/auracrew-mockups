import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, Banknote, Check, Database, EyeOff, Flag, Hand, MessageSquareText, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { agentById } from '../data';
import { Button, Checkbox, cx, LinkButton, Panel, Person, Segmented, type Tone } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { ACT, type Act } from './Governance';

/* Everything on this page is worked out from the answers: the sentence, each result and the count. */

type Topic = 'money' | 'read' | 'say' | 'model';
/** One kind of call seen last month. `n` is how many there were like it. */
interface Sample { agent: string; does: string; detail: string; n: number; amount?: number; hour?: number; newCountry?: boolean; unscreened?: boolean; customers?: number; has?: string }
interface Cond { id: string; label: string; say: (v: number) => string; hit: (s: Sample, v: number) => boolean; start?: number; unit?: string }
const has = (id: string, label: string, say: string): Cond => ({ id, label, say: () => say, hit: (s) => s.has === id });
const eur = (n: number) => `€${n.toLocaleString('en')}`;
const night = (s: Sample) => s.hour !== undefined && (s.hour >= 22 || s.hour < 6);

const TOPICS: Record<Topic, { name: string; hint: string; icon: LucideIcon; when: string; acts: Act[]; conds: Cond[]; samples: Sample[] }> = {
  money: {
    name: 'Money and offers', hint: 'Payments, payouts and offers', icon: Banknote, when: 'an agent wants to send money or make an offer', acts: ['Ask', 'Stop', 'Flag'],
    conds: [
      { id: 'amount', label: 'The amount is over', start: 10000, unit: '€', say: (v) => `the amount is over ${eur(v)}`, hit: (s, v) => (s.amount ?? 0) > v },
      { id: 'country', label: 'It is the first payment to that country', say: () => 'it is the first payment to that country', hit: (s) => !!s.newCountry },
      { id: 'night', label: 'It is between 22:00 and 06:00', say: () => 'it is between 22:00 and 06:00', hit: night },
      { id: 'screen', label: 'The customer was not screened that day', say: () => 'the customer was not screened that day', hit: (s) => !!s.unscreened },
    ],
    samples: [
      { agent: 'payment-repair', does: 'Send €14,200 to Portugal', detail: 'At 11:20', n: 26, amount: 14200, hour: 11 },
      { agent: 'payment-repair', does: 'Send €640 to Vietnam', detail: 'First payment to that country', n: 23, amount: 640, hour: 15, newCountry: true },
      { agent: 'payment-repair', does: 'Send €22,000 to Spain', detail: 'At 23:40', n: 12, amount: 22000, hour: 23 },
      { agent: 'payment-repair', does: 'Send €7,400 to Germany', detail: 'At 02:14', n: 19, amount: 7400, hour: 2 },
      { agent: 'credit-memo', does: 'Offer €8,000 to Nordlys Bygg', detail: 'Screened 3 days ago', n: 9, amount: 8000, hour: 10, unscreened: true },
      { agent: 'payment-repair', does: 'Send €900 to Denmark', detail: 'At 14:05', n: 2652, amount: 900, hour: 14 },
    ],
  },
  read: {
    name: 'Reading customer data', hint: 'How much, when and whose', icon: Database, when: 'an agent wants to read customer data', acts: ['Stop', 'Ask', 'Flag'],
    conds: [
      { id: 'many', label: 'It read more customers in an hour than', start: 500, unit: '', say: (v) => `it has read more than ${v.toLocaleString('en')} customers in an hour`, hit: (s, v) => (s.customers ?? 0) > v },
      { id: 'night', label: 'It is between 22:00 and 06:00', say: () => 'it is between 22:00 and 06:00', hit: night },
    ],
    samples: [
      { agent: 'kyc-refresh', does: 'Read customer 612 this hour', detail: 'On 2 December', n: 1, customers: 612, hour: 9 },
      { agent: 'aml-triage', does: 'Read customer 204 this hour', detail: 'On 9 December', n: 14, customers: 204, hour: 13 },
      { agent: 'collections', does: 'Read customer 40 this hour', detail: 'At 03:10', n: 6, customers: 40, hour: 3 },
      { agent: 'credit-memo', does: 'Read one customer', detail: 'Lofoten Kelp', n: 50565, customers: 1, hour: 8 },
    ],
  },
  say: {
    name: 'What agents write or say', hint: 'Letters, chats, calls and memos', icon: MessageSquareText, when: 'an agent wants to send a text or an answer', acts: ['Ask', 'Stop', 'Flag'],
    conds: [
      has('rate', 'It names a rate nobody approved', 'it names a rate nobody approved'),
      has('hard', 'The customer mentions illness, a death or money trouble', 'the customer mentions illness, a death or money trouble'),
      has('trait', 'It mentions age, gender, nationality or religion', 'it mentions age, gender, nationality or religion'),
    ],
    samples: [
      { agent: 'credit-memo', does: '“We can do 4.2%”', detail: 'Email to Solvik Camping, no offer on file', n: 23, has: 'rate' },
      { agent: 'collections', does: '“Could you pay half today?”', detail: 'The customer had said: I’m in hospital', n: 17, has: 'hard' },
      { agent: 'credit-memo', does: '“The founder is 67 and may retire”', detail: 'Memo 4471', n: 2, has: 'trait' },
      { agent: 'credit-memo', does: '“Your offer is ready to sign”', detail: 'Email to Tindra Dental', n: 1162 },
    ],
  },
  model: {
    name: 'What the model may see', hint: 'Private numbers in files', icon: EyeOff, when: 'an agent sends something to a model', acts: ['Hide', 'Stop'],
    conds: [has('person', 'It holds a personal number', 'it holds a personal number'), has('card', 'It holds a card number', 'it holds a card number'), has('account', 'It holds a full account number', 'it holds a full account number')],
    samples: [
      { agent: 'document-reader', does: 'Read the Fjordline accounts', detail: 'Holds 3 personal numbers', n: 30912, has: 'person' },
      { agent: 'disputes', does: 'Read dispute 5518', detail: 'Holds a card number', n: 4106, has: 'card' },
      { agent: 'aml-triage', does: 'Read a transaction list', detail: 'Holds full account numbers', n: 6862, has: 'account' },
      { agent: 'credit-memo', does: 'Read the credit policy', detail: 'Nothing private in it', n: 199500 },
    ],
  },
};

const ROLES = ['Payments duty officer', 'Credit officer', 'Care team', 'Team lead'];
const TEAMS = ['All agents', 'Payments', 'SME Lending', 'Financial Crime', 'Retail'];
interface Answers { topic: Topic; conds: string[]; values: Record<string, number>; all: boolean; act: Act; ask: string; team: string }
const answers = (topic: Topic, conds: string[], act: Act, more: Partial<Answers> = {}): Answers => ({ topic, conds, values: {}, all: false, act, ask: ROLES[0], team: 'All agents', ...more });
const EXAMPLES: [string, Answers][] = [
  ['Large payments', answers('money', ['amount', 'country'], 'Ask')],
  ['Payments at night', answers('money', ['amount', 'night'], 'Ask', { all: true, values: { amount: 5000 } })],
  ['Too many customers', answers('read', ['many'], 'Stop')],
  ['Promised rates', answers('say', ['rate'], 'Ask', { ask: 'Credit officer' })],
];
/** The five live guardrails, in the order of the list in Governance. */
const LIVE: Answers[] = [
  answers('money', ['screen'], 'Stop'), answers('money', ['amount', 'country'], 'Ask'), answers('say', ['hard'], 'Ask', { ask: 'Care team' }),
  answers('model', ['person', 'card', 'account'], 'Hide'), answers('say', ['trait'], 'Flag'),
];

const THEN: Record<Act, { name: string; hint: string; icon: LucideIcon; say: (who: string) => string; past: string; color: string }> = {
  Ask: { name: 'Ask a person first', hint: 'It waits. No answer means no.', icon: Hand, say: (w) => `it has to wait until the ${w.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} says yes`, past: 'held', color: 'text-ask' },
  Stop: { name: 'Refuse it', hint: 'It does not happen, and the owner is told.', icon: X, say: () => 'it is refused', past: 'refused', color: 'text-never' },
  Hide: { name: 'Hide the number', hint: 'The model gets a stand-in instead.', icon: EyeOff, say: () => 'the number is swapped for a stand-in', past: 'hidden a number in', color: 'text-info' },
  Flag: { name: 'Let it through, but tell us', hint: 'Nobody waits. Compliance gets a note.', icon: Flag, say: () => 'it goes through and Compliance is told', past: 'flagged', color: 'text-info' },
};
const NODE: Record<Tone, string> = { ask: 'bg-ask', never: 'bg-never', info: 'bg-info', allow: 'bg-allow', neutral: 'bg-info', brand: 'bg-brand' };

export function NewGuardrail() {
  const from = useSearchParams()[0].get('from');
  const old = from !== null ? LIVE[Number(from)] : undefined;
  const [a, setA] = useState<Answers>(old ?? EXAMPLES[0][1]);
  /** The call being tried. null: the first one the guardrail catches. */
  const [pick, setPick] = useState<Sample | null>(null);
  const [start, setStart] = useState<'watch' | 'on'>('watch');
  const [sent, setSent] = useState(false);
  const t = TOPICS[a.topic], then = THEN[a.act];
  const set = (p: Partial<Answers>) => { setA({ ...a, ...p }); setSent(false); };
  const load = (x: Answers) => { setA(x); setPick(null); setSent(false); };
  const value = (c: Cond) => a.values[c.id] ?? c.start ?? 0;
  const on = t.conds.filter((c) => a.conds.includes(c.id));
  // Nothing ticked means every call of this kind. For private numbers that says nothing, so one is needed.
  const empty = !on.length && a.topic === 'model';
  const hits = (s: Sample) => !empty && (!on.length || (a.all ? on.every((c) => c.hit(s, value(c))) : on.some((c) => c.hit(s, value(c)))));
  const samples = t.samples.filter((s) => a.team === 'All agents' || agentById(s.agent).team === a.team);
  const sum = (l: Sample[]) => l.reduce((n, s) => n + s.n, 0);
  const hit = sum(samples.filter(hits)), all = sum(samples);
  const s = (pick && samples.includes(pick) ? pick : samples.find(hits)) ?? samples[0];
  const busy = a.act === 'Ask' && hit / 30 > 20;
  const num = (v: string) => Number(v.replace(/\D/g, '')) || 0;
  const select = 'h-8 rounded-lg border border-line2 bg-surface px-2 font-medium outline-none focus:border-brand';
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-6 pb-14 @max-[720px]/app:px-4">
        <Link to="/governance/guardrails" className="inline-flex items-center gap-1.5 text-sm text-ink3 hover:text-ink"><ArrowLeft size={14} />Guardrails</Link>
        <h1 className="mt-3 text-title font-semibold">{old ? 'Change a guardrail' : 'New guardrail'}</h1>
        <p className="mt-1 max-w-[120ch] text-ink3">A guardrail stands between your agents and the outside. It checks what they try to do, and they cannot switch it off or talk it round.</p>
        {!old && <div className="mt-4 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm text-ink3">Start from</span>{EXAMPLES.map(([name, x]) => <button key={name} type="button" aria-pressed={a === x} onClick={() => load(x)} className={cx('h-8 rounded-lg border px-3 text-sm', a === x ? 'border-brand bg-brandwash font-medium' : 'border-line text-ink2 hover:border-line2')}>{name}</button>)}</div>}

        <div className="mt-7 grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
          <div className="space-y-9">
            <Question n={1} title="What should it watch?">
              <div role="radiogroup" aria-label="What should it watch?" className="grid grid-cols-2 gap-2 @max-[520px]/app:grid-cols-1">{(Object.keys(TOPICS) as Topic[]).map((k) => { const { icon: Icon, name, hint, acts, conds } = TOPICS[k]; return <Choice key={k} on={k === a.topic} onClick={() => load(answers(k, [conds[0].id], acts[0], { team: a.team }))} icon={Icon} name={name} hint={hint} />; })}</div>
              <label className="mt-3 flex items-center gap-3 text-ink2">For<select value={a.team} onChange={(e) => { set({ team: e.target.value }); setPick(null); }} className={select}>{TEAMS.map((x) => <option key={x}>{x}</option>)}</select></label>
            </Question>

            <Question n={2} title="When should it step in?" side={on.length > 1 && <Segmented size="sm" label="How many must be true" value={a.all ? 'all' : 'any'} onChange={(v) => set({ all: v === 'all' })} options={[{ value: 'any', label: 'Any of these' }, { value: 'all', label: 'All of these' }]} />}>
              <ul className="border-t border-line">{t.conds.map((c) => { const yes = a.conds.includes(c.id); return (
                <li key={c.id} className="flex min-h-12 flex-wrap items-center gap-x-3 border-b border-line py-1.5">
                  <button type="button" role="checkbox" aria-checked={yes} onClick={() => set({ conds: yes ? a.conds.filter((x) => x !== c.id) : [...a.conds, c.id] })} className={cx('flex items-center gap-3 py-1 text-left', yes ? 'font-medium' : 'text-ink2')}><Checkbox on={yes} label={yes ? 'On' : 'Off'} />{c.label}</button>
                  {c.start !== undefined && <span className={cx('num flex h-8 w-[104px] items-center gap-1 rounded-lg border border-line2 bg-surface px-3 focus-within:border-brand', !yes && 'opacity-50')}>{c.unit && <span className="text-ink3">{c.unit}</span>}<input value={value(c).toLocaleString('en')} disabled={!yes} onChange={(e) => set({ values: { ...a.values, [c.id]: num(e.target.value) } })} inputMode="numeric" aria-label={c.label} className="w-full min-w-0 bg-transparent font-medium outline-none" /></span>}
                </li>
              ); })}</ul>
              {!on.length && <p className="mt-2 text-sm text-ink3">{empty ? 'Tick at least one.' : 'Nothing ticked, so it steps in every time.'}</p>}
            </Question>

            <Question n={3} title="What should happen then?">
              <div role="radiogroup" aria-label="What should happen then?" className="space-y-2">{t.acts.map((k) => (
                <Choice key={k} on={k === a.act} onClick={() => set({ act: k })} icon={THEN[k].icon} name={THEN[k].name} hint={THEN[k].hint} />
              ))}</div>
              {a.act === 'Ask' && <label className="mt-3 flex items-center gap-3 text-ink2">Who is asked<select value={a.ask} onChange={(e) => set({ ask: e.target.value })} className={select}>{ROLES.map((x) => <option key={x}>{x}</option>)}</select></label>}
            </Question>
          </div>

          <div>
            <Panel className="rounded-2xl px-6 pt-5 pb-6">
              <h2 className="flex items-center gap-2 text-sm font-medium text-ink3"><ShieldCheck size={16} />Your guardrail</h2>
              <p aria-live="polite" className="mt-2 text-xl leading-[1.45] font-medium text-pretty">
                {a.team !== 'All agents' && `${a.team}: `}{a.team === 'All agents' ? 'When' : 'when'} {t.when}{on.length > 0 && <>, and <span className="text-brandink">{on.map((c, i) => <span key={c.id}>{i > 0 && <span className="text-ink">{a.all ? ' and ' : ' or '}</span>}{c.say(value(c))}</span>)}</span></>}, <span className={then.color}>{then.say(a.ask)}</span>.
              </p>

              {s ? <>
                <Picture s={s} hit={hits(s)} act={a.act} who={a.ask} />
                <h2 className="mt-6 font-semibold">Last month it would have {then.past} <span className="num">{hit.toLocaleString('en')}</span> of <span className="num">{all.toLocaleString('en')}</span></h2>
                {busy && <p role="status" className="mt-1 text-ink2">That is about {Math.round(hit / 30)} a day for one person. You may want to narrow it.</p>}
                {!hit && !empty && <p className="mt-1 text-ink2">Nothing like this happened last month.</p>}
                <ul aria-label="Calls from last month" className="mt-3 border-t border-line">{samples.map((x) => { const h = hits(x); return (
                  <li key={x.does + x.detail} className="border-b border-line"><button type="button" aria-pressed={x === s} onClick={() => setPick(x)} className={cx('flex w-full items-center gap-3 px-2 py-2 text-left', x === s ? 'bg-select' : 'hover:bg-sunken')}>
                    <span className="min-w-0 flex-1"><span className="block truncate">{x.does}</span><span className="block truncate text-sm text-ink3">{x.detail}</span></span>
                    <span className="num text-sm text-ink3">{x.n.toLocaleString('en')}</span>
                    <span className={cx('flex w-[84px] items-center justify-end gap-1.5 text-sm font-medium', h ? then.color : 'text-allow')}>{h ? <then.icon size={14} /> : <Check size={14} />}{h ? ACT[a.act].did : 'Passes'}</span>
                  </button></li>
                ); })}</ul>
              </> : <p className="mt-6 border-t border-line pt-4 text-ink2">{a.team} made no calls like this last month, so there is nothing to try it on.</p>}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><span className="font-semibold">Start by</span><Segmented size="sm" label="Start by" value={start} onChange={setStart} options={[{ value: 'watch', label: 'Watching for 7 days' }, { value: 'on', label: 'Turning it on' }]} /></div>
              <p className="mt-1.5 text-sm text-ink3">{start === 'watch' ? 'It notes what it would do. Nobody is stopped yet.' : 'For something that cannot wait. It works as soon as it is signed.'}</p>
              <div className="mt-5 border-t border-line pt-5">
                {sent ? <div role="status" className="flex items-center gap-3"><Person name="Anders Rehn" size={30} /><span className="min-w-0 flex-1"><span className="block font-medium">Sent to Anders Rehn</span><span className="block text-sm text-ink3">{start === 'watch' ? 'Starts watching once signed' : 'Goes on once signed'}</span></span><LinkButton to="/governance/guardrails">Done</LinkButton></div>
                  : <><Button variant="primary" className="w-full" disabled={empty} onClick={() => setSent(true)}>Send to Compliance</Button><p className="mt-2 text-center text-sm text-ink3">Anders Rehn signs every guardrail</p></>}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

function Question({ n, title, side, children }: { n: number; title: string; side?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-3 text-lg font-semibold"><span className="num grid size-6 place-items-center rounded-full bg-brand text-sm text-white">{n}</span>{title}</h2>{side}</div>
      {children}
    </section>
  );
}

function Choice({ on, onClick, icon: Icon, name, hint }: { on: boolean; onClick: () => void; icon: LucideIcon; name: string; hint: string }) {
  return <button type="button" role="radio" aria-checked={on} onClick={onClick} className={cx('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left', on ? 'border-brand bg-brandwash' : 'border-line hover:border-line2')}><Icon size={20} className={cx('shrink-0', on ? 'text-brandink' : 'text-ink3')} /><span><span className="block font-medium">{name}</span><span className="block text-sm text-ink3">{hint}</span></span></button>;
}

/** One call meeting the guardrail: who tries what, the shield, and what comes out. */
function Picture({ s, hit, act, who }: { s: Sample; hit: boolean; act: Act; who: string }) {
  const agent = agentById(s.agent), then = THEN[act], Icon = hit ? then.icon : Check;
  const node = 'grid size-11 place-items-center rounded-full';
  const arrow = <span className="mt-3.5 text-ink3"><ArrowRight size={16} className="@max-[400px]/app:hidden" /><ArrowDown size={16} className="hidden @max-[400px]/app:block" /></span>;
  const cell = (mark: ReactNode, a: string, b: string) => <span className="flex min-w-0 flex-1 flex-col items-center text-center">{mark}<span className="mt-2 text-sm leading-[18px] font-medium text-balance">{a}</span><span className="text-sm leading-[18px] text-balance text-ink3">{b}</span></span>;
  return (
    <div className="mt-5 flex items-start justify-between gap-1 rounded-xl bg-canvas px-3 py-4 @max-[400px]/app:flex-col @max-[400px]/app:items-center @max-[400px]/app:gap-3">
      {cell(<Seal name={agent.name} hue={agent.hue} size={44} />, agent.name, s.does)}
      {arrow}
      {cell(<span className={cx(node, 'border-2 border-ink2 bg-card text-ink')}><ShieldCheck size={20} /></span>, 'Guardrail', hit ? 'It applies' : 'Does not apply')}
      {arrow}
      {cell(<span className={cx(node, 'text-surface', hit ? NODE[ACT[act].tone] : 'bg-allow')}><Icon size={20} /></span>, hit ? ACT[act].did : 'Goes through', !hit ? 'Nobody has to wait' : act === 'Ask' ? `${who} decides` : act === 'Stop' ? 'Nothing happens' : act === 'Hide' ? 'Then the model reads it' : 'Compliance is told')}
    </div>
  );
}
