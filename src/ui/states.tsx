import { useEffect, useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, CircleAlert, CloudOff, History, RefreshCw, type LucideIcon } from 'lucide-react';
import { Button, cx, Panel, tableCols } from './kit';

/** `?state=loading|empty|error` on a main screen draws that state. No parameter draws the normal screen. */
export type ScreenState = 'loading' | 'empty' | 'error' | null;
export function useScreenState() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('state');
  const state: ScreenState = raw === 'loading' || raw === 'empty' || raw === 'error' ? raw : null;
  const go = (next: ScreenState) => setParams((p) => { const n = new URLSearchParams(p); if (next) n.set('state', next); else n.delete('state'); return n; }, { replace: true });
  /** "Try again": shows the loading state for a moment, then the screen. */
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const retry = () => { go('loading'); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => go(null), 900); };
  return { state, clear: () => go(null), retry };
}

/** Tab counts are unknown while a list loads or has failed, so they are left out rather than shown as zero. */
export const withoutCounts = <T extends { count?: number }>(items: T[], hide: boolean): T[] => (hide ? items.map((t) => ({ ...t, count: undefined })) : items);

/* ---- Loading ---- */

export function Bone({ w = '100%', h = 12, round, className }: { w?: number | string; h?: number; round?: boolean; className?: string }) {
  return <span className={cx('bone max-w-full shrink-0', className)} style={{ width: w, height: h, borderRadius: round ? 999 : Math.min(8, h / 2) }} />;
}
/** Two lines of text beside a seal or tile: the shape almost every row in the product has. */
export function BoneRow({ size = 30, a = '55%', b = '35%', square, className }: { size?: number; a?: string; b?: string; square?: boolean; className?: string }) {
  return <span className={cx('flex min-w-0 flex-1 items-center gap-3', className)}><span className="bone shrink-0" style={{ width: size, height: size, borderRadius: square ? 8 : 999 }} /><span className="min-w-0 flex-1 space-y-2"><Bone w={a} /><Bone w={b} h={9} /></span></span>;
}
export function Loading({ what, children, className }: { what: string; children: ReactNode; className?: string }) {
  return <div role="status" className={className}><span className="sr-only">Loading {what}</span><div aria-hidden="true" className="h-full">{children}</div></div>;
}
const WIDTHS = ['62%', '48%', '71%', '55%', '66%', '44%', '58%', '69%'];
/** `lead` is the shape of the first column: one line, an icon and one line, or two lines. Row heights match the loaded table, so nothing jumps. */
export function BoneTable({ what, head, cols, rows, right, wide, lead = 'line' }: { what: string; head: string[]; cols: string[]; rows: number; right?: number[]; wide?: number[]; lead?: 'line' | 'icon' | 'two' }) {
  return (
    <Loading what={what}>
      <Panel className="scroll">
        <table className={cx('w-full min-w-[720px] text-left [&_td]:border-t [&_td]:border-line [&_td]:px-4', tableCols(right, wide))}>
          <colgroup>{cols.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
          <thead><tr>{head.map((h) => <th key={h} className="h-10 px-4 text-sm font-medium text-ink3">{h}</th>)}</tr></thead>
          <tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}>{head.map((h, c) => <td key={h} className={lead === 'two' ? 'h-16' : 'h-[47px]'}>{c === 0 && lead === 'icon' ? <span className="flex items-center gap-3"><Bone w={17} h={17} /><Bone w={WIDTHS[r % 8]} /></span> : c === 0 && lead === 'two' ? <span className="block space-y-3"><Bone w={WIDTHS[r % 8]} /><Bone w={WIDTHS[(r + 3) % 8]} h={9} /></span> : <Bone w={c === 0 ? WIDTHS[r % 8] : `${40 + ((r * 3 + c * 7) % 5) * 8}%`} />}</td>)}</tr>)}</tbody>
        </table>
      </Panel>
    </Loading>
  );
}

/* ---- Empty ---- */

/** What the page is for and the one thing to do first, beside a drawing of what will be here. The drawing is dashed: nothing is real yet. */
export function Empty({ title, children, actions, ghost, below }: { title: string; children: ReactNode; actions: ReactNode; ghost: ReactNode; below?: ReactNode }) {
  return (
    <div>
      <div className="grid min-h-[320px] grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-12 rounded-2xl border border-line bg-card px-10 py-10 @max-[1000px]/app:grid-cols-1 @max-[1000px]/app:gap-8 @max-[720px]/app:px-5 @max-[720px]/app:py-6">
        <div>
          <h2 className="text-title font-semibold text-balance">{title}</h2>
          <div className="mt-2 max-w-[46ch] text-lg leading-6 text-ink2">{children}</div>
          <div className="mt-6 flex flex-wrap gap-2">{actions}</div>
        </div>
        <div aria-hidden="true" className="min-w-0 text-ink3 @max-[1000px]/app:order-first">{ghost}</div>
      </div>
      {below && <div className="mt-10">{below}</div>}
    </div>
  );
}

/* ---- Error ---- */

/**
 * A part that failed. Always in this order: what failed, what is still true, what to do.
 * `still` matters most in a bank: it says whether agents, money or records were touched.
 */
export function Problem({ title, children, still, actions, code, icon: Icon = CircleAlert, calm }: { title: string; children: ReactNode; still?: string[]; actions?: ReactNode; code?: string; icon?: LucideIcon; calm?: boolean }) {
  return (
    <div role="alert" className="max-w-[560px]">
      <Icon size={26} className={calm ? 'text-ink3' : 'text-never'} />
      <h2 className="mt-3 text-2xl leading-7 font-semibold text-balance">{title}</h2>
      <div className="mt-1.5 text-lg leading-6 text-ink2">{children}</div>
      {still && <ul className="mt-4 space-y-1.5">{still.map((s) => <li key={s} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-allow" />{s}</li>)}</ul>}
      {actions && <div className="mt-5 flex flex-wrap items-center gap-2">{actions}</div>}
      {code && <p className="num mt-5 text-sm text-ink3">If it keeps happening, give your administrator this reference: {code}</p>}
    </div>
  );
}
export const Retry = ({ onClick, size, primary = true }: { onClick: () => void; size?: 'sm'; primary?: boolean }) => <Button size={size} variant={primary ? 'primary' : 'secondary'} icon={RefreshCw} onClick={onClick}>Try again</Button>;

/** Across the top of a page that still works, but shows older data. */
export function Notice({ tone, title, children, action }: { tone: 'offline' | 'stale'; title: string; children: ReactNode; action?: ReactNode }) {
  const Icon = tone === 'offline' ? CloudOff : History;
  return (
    <div role="status" className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-xl bg-askwash px-4 py-3 @max-[720px]/app:items-start">
      <Icon size={20} className="shrink-0 text-ask @max-[720px]/app:mt-0.5" />
      <p className="min-w-0 flex-1 basis-64"><b className="font-semibold">{title}</b> <span className="text-ink2">{children}</span></p>
      {action}
    </div>
  );
}
