import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Check, ChevronDown, CircleAlert, EyeOff, Hand, Plus, RefreshCw, TriangleAlert } from 'lucide-react';
import { allTools, NEEDS, useCatalog, type Effect, type OwnKind } from '../catalog';
import { AddOwn, ConnectInline } from '../ui/Catalog';
import { APPS, agentById } from '../data';
import { AppTile, Badge, Button, cx, MoreLink, Person, ReviewBar, SearchField, Section, Segmented, Settled } from '../ui/kit';
import { forgetLast, settle, useNeeds } from '../ui/needs';
import { Seal } from '../ui/Seal';
import { useScreenState } from '../ui/states';
import { ConnectionsLoading } from './Loading';

type Row = { id: string; reads: number; writes: number; used: string[]; health: 'ok' | 'slow' | 'expired' | 'none'; calls: string };
const count = (id: string, reads: boolean) => allTools().filter((x) => x.app === id && (x.effect === 'Reads') === reads).length;
const ROWS: Row[] = [
  { id: 'core', reads: 15, writes: 8, used: ['credit-memo', 'aml-triage', 'payment-repair', 'collections'], health: 'ok', calls: '48,210' },
  { id: 'salesforce', reads: 12, writes: 9, used: ['credit-memo', 'kyc-refresh', 'complaints'], health: 'ok', calls: '12,904' },
  { id: 'comply', reads: 6, writes: 1, used: ['screening'], health: 'ok', calls: '18,066' },
  { id: 'companies', reads: 9, writes: 0, used: ['registry-lookup'], health: 'ok', calls: '15,360' },
  { id: 'bureau', reads: 4, writes: 0, used: ['credit-memo'], health: 'slow', calls: '1,236' },
  { id: 'scrive', reads: 3, writes: 4, used: ['credit-memo'], health: 'ok', calls: '604' },
  { id: 'banking', reads: 5, writes: 0, used: ['kyc-refresh', 'collections'], health: 'expired', calls: '2,118' },
  { id: 'warehouse', reads: 7, writes: 0, used: ['reg-reporting', 'aml-triage'], health: 'ok', calls: '9,440' },
  { id: 'docs', reads: 6, writes: 3, used: ['document-reader', 'credit-memo', 'kyc-refresh'], health: 'ok', calls: '31,077' },
  ...Object.keys(NEEDS).map((id): Row => ({ id, reads: count(id, true), writes: count(id, false), used: [], health: 'none', calls: '0' })),
];

const TROUBLE: Record<string, { what: string; effect: string }> = {
  banking: { what: 'Its sign-in ran out at 07:30', effect: 'KYC Refresh and Early Collections cannot read bank statements.' },
  bureau: { what: 'Answers take 9 seconds, usually 1', effect: 'Credit Memo waits longer. Nothing has failed.' },
};
/** Whose rights a call uses: one account for the system, or the person the task is for. */
type Sign = 'svc' | 'user';
const SIGN: Record<string, Sign> = { salesforce: 'user', docs: 'user' };
const RATE: Record<string, string> = { core: '600', salesforce: '300', docs: '300' };
const HIDES: Record<string, string> = { core: 'Personal, account and card numbers', salesforce: 'Personal numbers', docs: 'Personal numbers', warehouse: 'Account numbers' };

type Rule = 'free' | 'ask' | 'off';
const TOOLS: { name: string; code: string; write?: boolean; money?: boolean; rule: Rule; upTo?: string; calls: string }[] = [
  { name: 'Read account turnover', code: 'accounts.turnover', rule: 'free', calls: '18,402' },
  { name: 'Read customer profile', code: 'customers.get', rule: 'free', calls: '14,118' },
  { name: 'List transactions', code: 'transactions.list', rule: 'free', calls: '11,930' },
  { name: 'Resubmit a payment', code: 'payments.resubmit', write: true, money: true, rule: 'ask', upTo: '€10,000', calls: '2,741' },
  { name: 'Create a facility offer', code: 'facilities.offer', write: true, rule: 'ask', upTo: '€250,000', calls: '188' },
  { name: 'Block an account', code: 'accounts.block', write: true, rule: 'ask', calls: '31' },
  { name: 'Pay out a loan', code: 'loans.disburse', write: true, money: true, rule: 'off', calls: '0' },
  { name: 'Change an interest margin', code: 'pricing.override', write: true, rule: 'off', calls: '0' },
];

/** One tool of a system, with the most any agent may do with it. */
type Most = 'alone' | 'limit' | 'ask' | 'never';
interface Line { id: string; name: string; sub: string; effect: Effect; most: Most; upTo?: string }
const CORE: Line[] = TOOLS.map((t) => ({ id: t.code, name: t.name, sub: `${t.calls} calls in 30 days`, effect: t.money ? 'Moves money' : t.write ? 'Changes data' : 'Reads', most: t.rule === 'free' ? 'alone' : t.rule === 'off' ? 'never' : t.upTo ? 'limit' : 'ask', upTo: t.upTo }));
const linesOf = (app: string): Line[] => (app === 'core' ? CORE : allTools().filter((x) => x.app === app).map((x) => ({ id: x.id, name: x.name, sub: x.does, effect: x.effect, most: x.effect === 'Reads' ? 'alone' : x.effect === 'Moves money' ? 'never' : 'ask' })));

const COLS = 'grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_130px_110px_96px_16px] items-center gap-4 px-4 @max-[900px]/app:grid-cols-[minmax(0,1fr)_auto_16px]';
const WIDE = '@max-[900px]/app:hidden';
const some = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** What opens under a connected system: its tools with their ceilings, and the few things done to a connection. */
function Inside({ r, ceil, setMost, conf, setConf, onLeave }: { r: Row; ceil: Record<string, Most>; setMost: (key: string, m: Most, was: Most) => void; conf: Record<string, string>; setConf: (key: string, x: string, was: string) => void; onLeave: () => void }) {
  const lines = linesOf(r.id), more = r.reads + r.writes - lines.length;
  const [test, setTest] = useState<'no' | 'trying' | 'ok'>('no'), [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const users = r.used.map((id) => agentById(id).name);
  const sign0 = SIGN[r.id] ?? 'svc', rate0 = RATE[r.id] ?? '120';
  const sign = (conf[`${r.id}:sign`] ?? sign0) as Sign, rate = conf[`${r.id}:rate`] ?? rate0;
  const facts: [string, string][] = [['Hidden from the model', HIDES[r.id] ?? 'Nothing to hide'], ['A new or changed tool', 'Off until you allow it'], ['Used by', users.join(', ') || 'No agent yet']];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_260px] gap-x-10 gap-y-5 border-t border-line px-4 pt-4 pb-5 @max-[900px]/app:grid-cols-1">
      <div>
        <h3 className="text-sm font-medium text-ink3">The most any agent may do</h3>
        <ul>
          {lines.map((l) => {
            const key = `${r.id}:${l.id}`, most = ceil[key] ?? l.most;
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2.5 last:border-0">
                <span className="min-w-0 flex-1 basis-52"><span className="flex flex-wrap items-center gap-2 font-medium">{l.name}{l.effect !== 'Reads' && <Badge tone={l.effect === 'Moves money' ? 'never' : 'neutral'}>{l.effect}</Badge>}{key in ceil && <Badge tone="brand">Changed</Badge>}</span><span className="num block truncate text-sm text-ink3">{l.sub}</span></span>
                <Segmented size="sm" label={`${l.name}: the most any agent may do`} value={most} onChange={(m) => setMost(key, m, l.most)}
                  options={[{ value: 'alone', label: 'Alone' }, ...(l.upTo ? [{ value: 'limit' as Most, label: `Up to ${l.upTo}` }] : []), { value: 'ask', label: 'Asks' }, { value: 'never', label: 'Never' }]} />
              </li>
            );
          })}
        </ul>
        {more > 0 && <p className="mt-3"><MoreLink to={`/connections/${r.id}`}>{more} more tools</MoreLink></p>}
      </div>
      <aside>
        <div className="border-b border-line pb-3">
          <p className="mb-1.5 text-sm text-ink3">Signs in as</p>
          <Segmented size="sm" label={`${APPS[r.id].name}: signs in as`} value={sign} onChange={(x) => setConf(`${r.id}:sign`, x, sign0)} options={[{ value: 'svc', label: 'Its own account' }, { value: 'user', label: 'The person asking' }]} />
          <p className="mt-1.5 text-sm text-ink3">{sign === 'svc' ? 'Every agent gets the same rights.' : 'Only what that person may see.'}</p>
        </div>
        <label className="flex items-center justify-between gap-3 border-b border-line py-2 text-sm text-ink3">Calls a minute, at most<input value={rate} onChange={(e) => setConf(`${r.id}:rate`, e.target.value.replace(/\D/g, ''), rate0)} inputMode="numeric" className="num h-8 w-[68px] rounded-lg border border-line2 bg-surface px-2 text-right text-base font-medium text-ink outline-none focus:border-brand" /></label>
        <dl>{facts.map(([k, x]) => <div key={k} className="border-b border-line py-2"><dt className="text-sm text-ink3">{k}</dt><dd>{x}</dd></div>)}</dl>
        {leaving ? (
          <div role="alert" className="rise mt-3 rounded-xl bg-neverwash px-3 py-3">
            <p className="font-medium">{users.length ? `${users.join(', ')} would lose it.` : 'No agent uses it.'}</p>
            <div className="mt-2 flex gap-2"><Button size="sm" variant="danger" onClick={onLeave}>Disconnect</Button><Button size="sm" onClick={() => setLeaving(false)}>Keep it</Button></div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={test === 'trying'} onClick={() => { setTest('trying'); timer.current = window.setTimeout(() => setTest('ok'), 700); }}>{test === 'trying' ? <><RefreshCw size={14} className="animate-spin motion-reduce:animate-none" />Testing</> : 'Test'}</Button>
            <Button size="sm" variant="danger" onClick={() => setLeaving(true)}>Disconnect</Button>
            {test === 'ok' && <span role="status" className="flex items-center gap-1.5 text-sm text-ink2"><Check size={14} className="text-allow" />Answers in 0.4 seconds</span>}
          </div>
        )}
      </aside>
    </div>
  );
}

/** The first page of the Tool gateway: every system, connected in place, with what agents may do in it. */
export function ConnectionsBody({ add }: { add?: OwnKind }) {
  const { state } = useScreenState();
  const { connected, tools } = useCatalog();
  const [q, setQ] = useState('');
  const needs = useNeeds(), fixed = !needs.waits('tool:banking');
  const [sent, setSent] = useState(false);
  useEffect(() => forgetLast, []);
  const [params] = useSearchParams();
  const [show, changeShow] = useState<'all' | 'on' | 'off'>(() => (params.get('show') === 'off' ? 'off' : 'all'));
  const [open, setOpen] = useState(() => params.get('open') ?? undefined), [join, setJoin] = useState(() => params.get('join') ?? undefined);
  /** Connected a moment ago: it stays where it was clicked until its tools are opened. */
  const [fresh, setFresh] = useState<string[]>([]);
  const [top, setTop] = useState<string[]>([]), [gone, setGone] = useState<string[]>([]);
  const [ceil, setCeil] = useState<Record<string, Most>>({}), [review, setReview] = useState(false);
  const [conf, changeConf] = useState<Record<string, string>>({});
  /** A tool that changed upstream is off until someone has looked. A colleague's request waits the same way. */
  const [look, setLook] = useState(() => params.get('look') === 'change');
  const [own, setOwn] = useState(add);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => list.current?.querySelector(`[data-row="${open}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (!join) return;
    const t = window.setTimeout(() => list.current?.querySelector(`[data-join="${join}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
    return () => window.clearTimeout(t);
  }, [join]);
  const refused = state === 'error';
  const mine = [...new Set(tools.filter((x) => x.app?.startsWith('own-')).map((x) => x.app!))].map((id): Row => ({ id, reads: tools.filter((x) => x.app === id && x.effect === 'Reads').length, writes: tools.filter((x) => x.app === id && x.effect !== 'Reads').length, used: [], health: 'ok', calls: '0' }));
  const all = [...mine, ...ROWS].map((r): Row => (gone.includes(r.id) ? { ...r, health: 'none' } : (fixed && r.id === 'banking') || (r.health === 'none' && connected(r.id) && !fresh.includes(r.id)) ? { ...r, health: 'ok' } : r));
  const joined = all.filter((r) => r.health !== 'none' || fresh.includes(r.id)).length;
  const match = all.filter((r) => APPS[r.id].name.toLowerCase().includes(q.trim().toLowerCase()));
  // A slow system waits for a look once. After that it is an ordinary row that says it is slow.
  const watched = !needs.waits('tool:bureau');
  const trouble = show === 'off' ? [] : match.filter((r) => r.health === 'expired' || (r.health === 'slow' && !watched)).sort((x) => (x.health === 'expired' ? -1 : 1));
  const on = show === 'off' ? [] : match.filter((r) => r.health === 'ok' || (r.health === 'slow' && watched)).sort((x, y) => Number(top.includes(y.id)) - Number(top.includes(x.id)));
  const off = show === 'on' ? [] : match.filter((r) => r.health === 'none');
  const setShow = (s: typeof show) => { changeShow(s); setFresh([]); };
  const promote = (id: string) => { setFresh(fresh.filter((x) => x !== id)); setTop([id, ...top]); setOpen(id); };
  const setMost = (key: string, m: Most, was: Most) => { setReview(false); setCeil(({ [key]: _, ...rest }) => (m === was ? rest : { ...rest, [key]: m })); };
  const setConf = (key: string, x: string, was: string) => { setReview(false); changeConf(({ [key]: _, ...rest }) => (x === was ? rest : { ...rest, [key]: x })); };
  const changes = Object.keys(ceil).length + Object.keys(conf).length;
  const notes = show !== 'off' && !q.trim() && !refused;
  const drifted = notes && needs.waits('tool:drift') && !gone.includes('salesforce'), wished = notes && needs.waits('tool:wish') && !connected('slack') && !fresh.includes('slack');
  const said = notes ? needs.last('tool') : undefined;
  if (state === 'loading') return <ConnectionsLoading />;
  return (
    <div ref={list}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented size="sm" label="Show" value={show} onChange={setShow} options={([['all', 'All', all.length], ['on', 'Connected', joined], ['off', 'To connect', all.length - joined]] as const).map(([value, l, n]) => ({ value, label: <>{l}<span className="num text-ink2">{n}</span></> }))} />
        <div className="flex flex-wrap items-center gap-2 @max-[720px]/app:w-full"><SearchField placeholder="Search systems" value={q} onChange={setQ} className="w-56 @max-[720px]/app:w-full" /><Button icon={Plus} variant="primary" onClick={() => setOwn('mcp')}>Add your own</Button></div>
      </div>
      <div className="space-y-8">
        {(trouble.length > 0 || drifted || wished || said) && (
          <Section title={trouble.length > 0 || drifted || wished ? 'Needs attention' : 'Nothing needs you'}>
            <ul className="overflow-hidden rounded-xl border border-line2 bg-card [&>li+li]:border-t [&>li+li]:border-line">
              {trouble.map((r, i) => {
                const app = APPS[r.id], bad = r.health === 'expired';
                if (bad && refused) return (
                  <li key={r.id} role="alert" className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4">
                    <AppTile of={app} size={36} />
                    <div className="min-w-0 flex-1 basis-64">
                      <p><span className="font-semibold">{app.name}</span> <span className="ml-1.5 inline-flex items-center gap-1 font-medium text-never @max-[720px]/app:ml-0"><CircleAlert size={14} />Signing in again did not work</span></p>
                      <p className="mt-1 max-w-[64ch] text-ink2">Our certificate for {app.name} ran out at 07:30 today, so it refuses every sign-in. Someone in IT has to upload a new one.</p>
                      <p className="mt-2 max-w-[64ch] text-ink2"><b className="font-medium text-ink">What waits:</b> 14 tasks in KYC Refresh wait. Early Collections is paused.</p>
                    </div>
                    {sent ? <p className="flex items-center gap-1.5 font-medium"><Check size={16} className="text-allow" />Sent to IT just now</p> : <div className="flex gap-2"><Button size="sm" variant="primary" onClick={() => setSent(true)}>Send to IT</Button><Button size="sm">Upload certificate</Button></div>}
                  </li>
                );
                return (
                  <li key={r.id} className={cx('flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4', i > 0 && 'border-t border-line')}>
                    <AppTile of={app} size={36} />
                    <div className="min-w-0 flex-1 basis-64"><p><Link to={`/connections/${r.id}`} className="font-semibold hover:text-brandink">{app.name}</Link> <span className={cx('ml-1.5 inline-flex items-center gap-1 font-medium @max-[720px]/app:ml-0', bad ? 'text-never' : 'text-ask')}>{bad ? <CircleAlert size={14} /> : <TriangleAlert size={14} />}{TROUBLE[r.id].what}</span></p><p className="text-ink2">{TROUBLE[r.id].effect}</p></div>
                    {bad ? <Button size="sm" variant="primary" icon={RefreshCw} onClick={() => settle('tool:banking', 'fixed', `${app.name} is signed in again.`, false)}>Sign in again</Button>
                      : <Button size="sm" onClick={() => settle('tool:bureau', 'told', `You will be told when ${app.name} recovers.`)}>Tell me when it recovers</Button>}
                  </li>
                );
              })}
              {drifted && (
                <li className="border-t border-line px-4 py-4 first:border-t-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <AppTile of={APPS.salesforce} size={36} />
                    <div className="min-w-0 flex-1 basis-64"><p><span className="font-semibold">Salesforce</span> <span className="ml-1.5 inline-flex items-center gap-1 font-medium text-ask @max-[720px]/app:ml-0"><TriangleAlert size={14} />Changed what a tool does, last night</span></p><p className="text-ink2">“Update a contact” is off until you look.</p></div>
                    <Button size="sm" variant={look ? 'secondary' : 'primary'} aria-expanded={look} onClick={() => setLook(!look)}>{look ? 'Close' : 'See the change'}</Button>
                  </div>
                  <div className="fold" data-open={look} inert={!look}><div className="min-h-0 overflow-hidden">
                    <div className="mt-4 grid grid-cols-2 gap-3 @max-[720px]/app:grid-cols-1">
                      <div className="rounded-xl bg-canvas px-4 py-3"><p className="text-sm text-ink3">What you allowed, 3 March</p><p className="mt-1">Changes a contact’s phone number and address.</p></div>
                      <div className="rounded-xl bg-askwash px-4 py-3"><p className="text-sm text-ink3">What it says now</p><p className="mt-1">Changes a contact’s phone number and address, <b className="font-semibold">and emails the contact to confirm</b>.</p></div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2"><Button size="sm" variant="primary" onClick={() => settle('tool:drift', 'allowed', '“Update a contact” is on again, as it reads now.')}>Allow the new version</Button><Button size="sm" onClick={() => settle('tool:drift', 'off', '“Update a contact” stays off. KYC Refresh was told.')}>Keep it off</Button><span className="text-sm text-ink3">Used by KYC Refresh. It waits until you choose.</span></div>
                  </div></div>
                </li>
              )}
              {wished && (
                <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line px-4 py-4 first:border-t-0">
                  <Person name="Nils Aker" size={36} />
                  <div className="min-w-0 flex-1 basis-64"><p><span className="font-semibold">Nils Aker asks for Slack</span></p><p className="text-ink2">So AML Triage can post alerts to the duty channel.</p></div>
                  <div className="flex gap-2"><Button size="sm" variant="primary" onClick={() => { changeShow('all'); setJoin('slack'); settle('tool:wish', 'connect'); }}>Connect Slack</Button><Button size="sm" onClick={() => settle('tool:wish', 'refused', 'Slack is refused. Nils Aker was told.')}>Refuse</Button></div>
                </li>
              )}
              <Settled at="tool" />
            </ul>
          </Section>
        )}
        {on.length > 0 && (
          <Section title="Connected">
            <div className="overflow-hidden rounded-xl border border-line bg-card">
              <div className={cx(COLS, 'h-9 text-sm font-medium text-ink3', WIDE)}><span>System</span><span>Tools</span><span>Used by</span><span className="text-right">Calls, 30 days</span><span className="text-right">State</span><span /></div>
              {on.map((r, i) => {
                const app = APPS[r.id], isOpen = open === r.id;
                return (
                  <div key={r.id} data-row={r.id} className={cx('scroll-my-4 border-t border-line', i === 0 && '@max-[900px]/app:border-t-0')}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? undefined : r.id)} className={cx(COLS, 'group w-full py-2 text-left transition-colors hover:bg-sunken', isOpen && 'bg-sunken')}>
                      <span className="flex min-w-0 items-center gap-3"><AppTile of={app} size={30} /><span className="min-w-0"><span className="block truncate font-medium group-hover:text-brandink">{app.name}</span><span className="block truncate text-sm text-ink3">{app.kind}</span></span></span>
                      <span className={cx('num text-ink2', WIDE)}>{r.reads > 0 && `${r.reads} read`}{r.reads > 0 && r.writes > 0 && ', '}{r.writes > 0 && <span className="text-ink">{r.writes} change data</span>}</span>
                      <span className={cx('flex -space-x-1.5', WIDE)}>{r.used.map((id) => <span key={id} title={agentById(id).name}><Seal name={agentById(id).name} hue={agentById(id).hue} size={22} /></span>)}</span>
                      <span className={cx('num text-right text-ink2', WIDE)}>{r.calls}</span>
                      {r.health === 'slow' ? <span className="flex items-center justify-end gap-1.5 text-sm font-medium text-ask"><TriangleAlert size={14} />Slow</span> : <span className="flex items-center justify-end gap-1.5 text-sm text-ink2"><Check size={14} className="text-allow" />{top.includes(r.id) || r.id.startsWith('own-') ? 'New' : 'Healthy'}</span>}
                      <ChevronDown size={16} className={cx('text-ink3 transition-transform duration-200', isOpen && 'rotate-180')} />
                    </button>
                    <div className="fold" data-open={isOpen} inert={!isOpen}><div className="min-h-0 overflow-hidden"><Inside r={r} ceil={ceil} setMost={setMost} conf={conf} setConf={setConf} onLeave={() => { setGone([...gone, r.id]); setOpen(undefined); }} /></div></div>
                  </div>
                );
              })}
            </div>
          </Section>
        )}
        {off.length > 0 && (
          <Section title="Ready to connect" action={<span className="flex items-center gap-1.5 text-sm text-ink3"><BadgeCheck size={14} />Verified publishers</span>}>
            <ul className="grid grid-cols-3 gap-x-10 @max-[900px]/app:grid-cols-1">
              {off.map((r) => {
                const a = APPS[r.id], isNew = fresh.includes(r.id), asking = join === r.id && !isNew;
                return (
                  <li key={r.id} data-join={r.id} className="scroll-my-4 border-t border-line py-3">
                    <div className="flex items-center gap-3">
                      <AppTile of={a} size={30} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.name}</span><span className="flex items-center gap-1 truncate text-sm text-ink3">{isNew ? <><Check size={14} className="shrink-0 text-allow" />Connected, {some(r.reads + r.writes, 'tool')}</> : a.kind}</span></span>
                      {isNew ? <Button size="sm" onClick={() => promote(r.id)}>Set limits</Button> : <Button size="sm" aria-expanded={asking} onClick={() => setJoin(asking ? undefined : r.id)}>{asking ? 'Close' : 'Connect'}</Button>}
                    </div>
                    {asking && <div className="mt-3"><ConnectInline app={r.id} onDone={() => { setFresh((f) => [...f, r.id]); setGone((g) => g.filter((x) => x !== r.id)); setJoin(undefined); }} /></div>}
                  </li>
                );
              })}
            </ul>
          </Section>
        )}
        {!match.length && <p className="py-16 text-center text-ink3">No system by that name. <button type="button" onClick={() => setOwn('mcp')} className="font-medium text-brandink hover:underline">Add your own</button></p>}
      </div>
      <p className="mt-8 text-sm text-ink3">Built-in tools need no connection. <Link to="/tool-gateway/catalog" className="font-medium text-brandink hover:underline">See all tools</Link></p>
      <ReviewBar changes={changes} sent={review} onSend={() => setReview(true)} onBack={() => setReview(false)} onUndo={() => { setCeil({}); changeConf({}); }} />
      {own && <AddOwn start={own} onClose={() => setOwn(undefined)} />}
    </div>
  );
}

const LOG: { who: string; what: string; at: string; res: 'Done' | 'Held' | 'Refused' }[] = [
  { who: 'credit-memo', what: 'facilities.offer', at: '09:36:12', res: 'Held' },
  { who: 'payment-repair', what: 'payments.resubmit', at: '09:35:58', res: 'Done' },
  { who: 'aml-triage', what: 'transactions.list', at: '09:35:41', res: 'Done' },
  { who: 'collections', what: 'accounts.block', at: '08:14:03', res: 'Refused' },
  { who: 'credit-memo', what: 'accounts.turnover', at: '09:15:20', res: 'Done' },
];

export function ConnectionScreen() {
  const a = APPS[useParams().id ?? 'core'] ?? APPS.core;
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-6 pb-14 @max-[720px]/app:px-4">
        <Link to="/tool-gateway/connections" className="inline-flex items-center gap-1.5 text-sm text-ink3 hover:text-ink"><ArrowLeft size={14} />Tool gateway</Link>
        <header className="mt-3 flex flex-wrap items-center gap-4">
          <AppTile of={a} size={56} />
          <div className="min-w-0 flex-1 basis-64"><h1 className="text-title font-semibold">{a.name}</h1><p className="text-ink3">{a.kind}, inside your network. Signs in as its own service account.</p></div>
          <Badge tone="allow" icon={Check}>Healthy</Badge><Button>Test</Button><Button variant="danger">Disconnect</Button>
        </header>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)_330px] gap-10 @max-[1180px]/app:grid-cols-1">
          <Section title="The most any agent may do" action={<MoreLink to="/tool-gateway/tools">Change the limits</MoreLink>}>
            <div className="rounded-xl border border-line bg-card">
              {TOOLS.map((t, i) => (
                <div key={t.code} className={cx('flex items-center gap-3 px-4 py-3 @max-[720px]/app:flex-wrap', i > 0 && 'border-t border-line')}>
                  <div className="min-w-0 flex-1 @max-[720px]/app:basis-full"><p className="flex items-center gap-2 font-medium">{t.name}{t.money ? <Badge tone="never">Moves money</Badge> : t.write && <Badge>Changes data</Badge>}</p><p className="font-mono text-xs text-ink3">{t.code}</p></div>
                  <span className="num w-20 text-right text-sm @max-[720px]/app:mr-auto @max-[720px]/app:text-left text-ink3">{t.calls} calls</span>
                  <span className="num flex w-[120px] items-center gap-1.5"><span className={cx(t.rule === 'free' ? 'auth-alone' : t.rule === 'off' ? 'auth-never' : 'auth-ask', 'size-2.5 rounded-[3px]')} />{t.rule === 'free' ? 'Alone' : t.rule === 'off' ? 'Never' : t.upTo ? `Up to ${t.upTo}` : 'Always asks'}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-ink3">8 of 23 tools shown, most used and most sensitive first.</p>
          </Section>
          <aside className="space-y-8">
            <Section title="Hidden from the model">
              <ul className="space-y-3">{[['Personal number', '19•••••• ••••'], ['Account number', 'NO93 •••• ••••'], ['Card number', '•••• 4417']].map(([k, v]) => <li key={k} className="flex items-center gap-3"><EyeOff size={16} className="text-ink3" />{k}<span className="num ml-auto text-ink3">{v}</span></li>)}</ul>
              <p className="mt-3 text-sm text-ink3">People and tools still see the real values.</p>
            </Section>
            <Section title="Latest calls">
              <ul>{LOG.map((l) => { const g = agentById(l.who); return <li key={l.at} className="flex items-center gap-3 border-b border-line py-3 last:border-0"><Seal name={g.name} hue={g.hue} size={24} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.name}</span><span className="block truncate font-mono text-xs text-ink3">{l.what}</span></span><span className="text-right">{l.res === 'Done' ? <span className="text-ink2">Done</span> : <Badge tone={l.res === 'Held' ? 'ask' : 'never'} icon={l.res === 'Held' ? Hand : undefined}>{l.res}</Badge>}<span className="num block text-xs text-ink3">{l.at}</span></span></li>; })}</ul>
            </Section>
          </aside>
        </div>
      </div>
    </div>
  );
}
