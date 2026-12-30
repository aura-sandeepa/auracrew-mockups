import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Download, Flag, Hand, X, type LucideIcon } from 'lucide-react';
import { agentById } from '../data';
import { Badge, Button, cx, Panel, SearchField, Segmented, useReveal, type Tone } from './kit';
import { Seal } from './Seal';

/**
 * The gate: every call passes the same checks, in the same order. It draws two things with one picture:
 * totals (how much each check stopped) and, when a call is chosen, that one call's way through.
 */
export interface GateCheck { id: string; name: string; icon: LucideIcon; stopped: number; word: string; kind: 'never' | 'ask' | 'info'; how: string; model?: boolean }
export type Result = 'Allowed' | 'Held' | 'Refused' | 'Flagged';
export interface GateCall {
  id: string; agent?: string; who: string; what: string; on: string; at: string; result: Result;
  /** Why, per check, up to and including the one that stopped it. */
  path: Record<string, string>; stop?: string;
  asked: [string, string][]; next: string; go?: { label: string; to: string };
}
export const RESULT: Record<Result, { tone: Tone; icon: LucideIcon }> = {
  Allowed: { tone: 'allow', icon: Check }, Held: { tone: 'ask', icon: Hand }, Refused: { tone: 'never', icon: X }, Flagged: { tone: 'info', icon: Flag },
};
const STOP_CLASS = { never: 'auth-never', ask: 'auth-ask', info: 'bg-info' };
const NODE: Record<Result, string> = { Allowed: 'bg-allow text-surface', Held: 'bg-ask text-surface', Refused: 'bg-never text-surface', Flagged: 'bg-info text-surface' };

export function Gate({ checks, from, to, sel, onSel, call }: {
  checks: GateCheck[]; from: [string, string]; to: [string, string]; sel?: string | null; onSel?: (id: string | null) => void; call?: GateCall;
}) {
  const stopAt = call?.stop && call.result !== 'Flagged' ? checks.findIndex((c) => c.id === call.stop) : checks.length;
  const reaches = (i: number) => !call || i <= stopAt;
  // One line across, solid as far as the call got. The end boxes are 112px wide, so their middles are at 56px.
  const got = reaches(checks.length) ? 'calc(100% - 56px)' : `calc(112px + (100% - 224px) * ${(stopAt + 0.5) / checks.length})`;
  const line = 'pointer-events-none absolute top-[76px] z-[5] -translate-y-1/2';
  const node = (c: GateCheck, i: number) => {
    const here = call?.stop === c.id ? call.result : null;
    const Icon = here ? RESULT[here].icon : call && reaches(i) ? Check : c.icon;
    return <span className={cx('relative z-10 grid size-11 place-items-center rounded-full', here ? NODE[here] : call && !reaches(i) ? 'border-2 border-dashed border-line2 bg-card text-ink3' : call ? 'bg-allow text-surface' : c.model ? 'bg-brand text-white' : 'border-2 border-allow bg-card text-allow')}><Icon size={20} /></span>;
  };
  const under = (c: GateCheck, i: number) => {
    if (call) return <span className={cx('text-sm leading-[18px] text-balance', call.stop === c.id ? 'font-medium text-ink' : 'text-ink3')}>{reaches(i) ? call.path[c.id] : 'Not reached'}</span>;
    if (!c.stopped) return <span className="text-sm text-ink3">{c.word}</span>;
    return <span className="num inline-flex items-center gap-1.5 text-sm"><span className={cx(STOP_CLASS[c.kind], 'size-2.5 rounded-[3px]')} /><span><b className="font-semibold">{c.stopped.toLocaleString('en')}</b> <span className="text-ink2">{c.word}</span></span></span>;
  };
  const end = ([n, t]: [string, string]) => (
    <div className="flex flex-col items-center pt-3 text-center">
      <span className="h-10" />
      <span className="relative flex h-12 w-full items-center justify-center">
        <span className="num relative z-10 rounded-lg border border-line2 bg-card px-3 py-1.5 text-lg font-semibold whitespace-nowrap">{n}</span>
      </span>
      <span className="mt-2 text-sm leading-[18px] text-balance text-ink3">{t}</span>
    </div>
  );
  return (
    <Panel className="px-3 pt-1 pb-3">
      <div className="relative isolate grid @max-[900px]/app:hidden" style={{ gridTemplateColumns: `112px repeat(${checks.length}, minmax(0, 1fr)) 112px` }}>
        <span className={cx(line, 'gate-line h-1.5')} style={{ left: 56, width: `calc(${got} - 56px)` }} />
        {!reaches(checks.length) && <span className={cx(line, 'border-t-2 border-dashed border-line2')} style={{ left: got, right: 56 }} />}
        {end(from)}
        {checks.map((c, i) => (
          <button key={c.id} type="button" onClick={() => onSel?.(sel === c.id ? null : c.id)} aria-pressed={sel === c.id} className={cx('flex flex-col items-center rounded-xl pt-3 pb-3 text-center', sel === c.id ? 'bg-select' : 'hover:bg-sunken')}>
            <span className="flex h-10 items-end justify-center px-1.5 pb-1.5 leading-[18px] font-medium text-balance">{c.name}</span>
            <span className="relative flex h-12 w-full items-center justify-center">
              {node(c, i)}
            </span>
            <span className="mt-2 px-2">{under(c, i)}</span>
          </button>
        ))}
        {end(to)}
      </div>
      <ol className="hidden px-1 pt-2 @max-[900px]/app:block">
        {checks.map((c, i) => (
          <li key={c.id}>
            <button type="button" onClick={() => onSel?.(sel === c.id ? null : c.id)} aria-pressed={sel === c.id} className={cx('relative flex w-full items-center gap-4 rounded-xl px-2 py-2 text-left', sel === c.id && 'bg-select')}>
              {i < checks.length - 1 && <span className={cx('absolute top-1/2 left-[27px] h-full', reaches(i + 1) ? 'w-1.5 bg-allow' : 'ml-0.5 w-0 border-l-2 border-dashed border-line2')} />}
              {node(c, i)}<span className="min-w-0"><span className="block font-medium">{c.name}</span>{under(c, i)}</span>
            </button>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

type Ended = 'all' | 'held' | 'refused' | 'through';
const ENDED: [Ended, string][] = [['all', 'All'], ['held', 'Held'], ['refused', 'Refused'], ['through', 'Went through']];

/** Picture, list and detail for one gateway. All three gateways use it, so they are learned once. The address keeps the choice, so Back and links work. */
export function GateCalls({ checks, calls, from, to, renderGo }: { checks: GateCheck[]; calls: GateCall[]; from: [string, string]; to: [string, string]; renderGo: (go: NonNullable<GateCall['go']>) => ReactNode }) {
  const [params, setParams] = useSearchParams();
  const [top, reveal] = useReveal<HTMLDivElement>();
  const picked = params.get('call'), check = params.get('check');
  const setPicked = (id: string | null) => setParams({ ...(check && { check }), ...(id && { call: id }) });
  const call = calls.find((c) => c.id === picked);
  const chosen = checks.find((c) => c.id === check);
  const [ended, setEnded] = useState<Ended>('all'), [q, setQ] = useState('');
  const endOf = (c: GateCall): Ended => (c.result === 'Held' ? 'held' : c.result === 'Refused' ? 'refused' : 'through');
  const found = calls.filter((c) => (!check || c.stop === check) && `${c.who} ${c.what} ${c.on}`.toLowerCase().includes(q.trim().toLowerCase()));
  const rows = found.filter((c) => ended === 'all' || endOf(c) === ended);
  const pickCheck = (id: string | null) => setParams(id ? { check: id } : {});
  const [sent, setSent] = useState(false);
  return (
    <>
      <div ref={top} className="mb-3 flex min-h-9 scroll-mt-4 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl leading-6 font-semibold">{call ? <>{call.who}: {call.what.charAt(0).toLowerCase() + call.what.slice(1)}, {call.on}</> : 'Every call, the same checks'}</h2>
        {call ? <Button size="sm" onClick={() => setPicked(null)}>Back to all calls</Button> : <span className="flex items-center gap-3"><span className="text-sm text-ink3">Last 30 days</span><Button size="sm" icon={sent ? Check : Download} onClick={() => setSent(true)}>{sent ? 'Sent to your log store' : 'Export'}</Button></span>}
      </div>
      <Gate checks={checks} from={call ? ['1 call', call.at] : from} to={call ? [call.result === 'Allowed' || call.result === 'Flagged' ? 'Done' : 'Not sent', call.result === 'Allowed' || call.result === 'Flagged' ? 'It went through' : 'Nothing has happened'] : to} sel={check} onSel={pickCheck} call={call} />
      <div className={cx('mt-8 grid gap-10 @max-[1000px]/app:grid-cols-1', (call || chosen) && 'grid-cols-[minmax(0,1fr)_360px]')}>
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 className="text-lg font-semibold">{chosen ? `Stopped at “${chosen.name}”` : 'Latest calls'}</h2>
            <div className="flex flex-wrap items-center gap-2 @max-[720px]/app:w-full">
              {!chosen && <Segmented size="sm" label="How it ended" value={ended} onChange={setEnded} options={ENDED.map(([value, l]) => ({ value, label: <>{l}<span className="num text-ink2">{found.filter((c) => value === 'all' || endOf(c) === value).length}</span></> }))} />}
              <SearchField placeholder="Search calls" value={q} onChange={setQ} className="w-52 @max-[720px]/app:w-full" />
            </div>
          </div>
          <ul className="border-t border-line">
            {rows.map((c) => (
              <li key={c.id} className="border-b border-line">
                <button type="button" onClick={() => { setPicked(c.id === picked ? null : c.id); reveal(); }} aria-pressed={c.id === picked} className={cx('flex w-full items-center gap-3 px-2 py-3 text-left', c.id === picked ? 'bg-select' : 'hover:bg-sunken')}>
                  {c.agent ? <Seal name={agentById(c.agent).name} hue={agentById(c.agent).hue} size={30} /> : <span className="grid size-[30px] shrink-0 place-items-center rounded-lg bg-ink/7 text-xs font-semibold text-ink2">{c.who.slice(0, 2)}</span>}
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.what}</span><span className="block truncate text-sm text-ink3">{c.who}, {c.on}</span></span>
                  <span className="num shrink-0 text-sm text-ink3">{c.at}</span>
                  <span className="flex w-[82px] shrink-0 justify-end"><Badge tone={RESULT[c.result].tone} icon={RESULT[c.result].icon}>{c.result}</Badge></span>
                </button>
              </li>
            ))}
            {!rows.length && <li className="border-b border-line py-8 text-center text-ink3">{q.trim() || ended !== 'all' ? 'No call matches.' : 'Nothing in the latest calls stopped here.'}</li>}
          </ul>
        </section>
        {(call || chosen) && <aside>
          {call ? (
            <>
              <h2 className="text-lg font-semibold">What it asked for</h2>
              <dl className="num mt-2 border-t border-line">{call.asked.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-ink3">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
              <h2 className="mt-6 text-lg font-semibold">What happens now</h2>
              <p className="mt-1.5 text-ink2">{call.next}</p>
              {call.go && <div className="mt-4">{renderGo(call.go)}</div>}
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold">{chosen?.name}</h2>
              <p className="mt-1.5 text-ink2">{chosen?.how}</p>
              <Button size="sm" className="mt-4" onClick={() => pickCheck(null)}>Show all calls<ArrowRight size={14} /></Button>
            </>
          )}
        </aside>}
      </div>
    </>
  );
}
