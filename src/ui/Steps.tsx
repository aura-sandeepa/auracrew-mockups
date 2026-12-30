import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, Clock, X, type LucideIcon } from 'lucide-react';
import { Badge, cx, Panel, Person } from './kit';

/** Making an agent and making a SmartFlow take the same two steps in the same frame, so they are learned once. */
export function StepsFrame({ steps, at, onGo, back, mark, name, sub, next, note, children }: {
  steps: readonly (readonly [id: string, name: string])[]; at: number; onGo: (i: number) => void;
  back: { to: string; label: string }; mark: ReactNode; name: ReactNode; sub: string; next?: ReactNode; note?: ReactNode; children: ReactNode;
}) {
  // A new screen starts at its top, wherever the last one was left.
  const pane = useRef<HTMLDivElement>(null);
  useEffect(() => { pane.current?.scrollTo({ top: 0 }); }, [at]);
  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-6 py-3 @max-[720px]/app:px-4">
        <Link to={back.to} aria-label={back.label} className="grid size-8 place-items-center rounded-lg text-ink3 hover:bg-select hover:text-ink"><ArrowLeft size={16} /></Link>
        {mark}
        <span className="mr-auto min-w-0"><span className="block leading-5 font-semibold">{name}</span><span className="block text-sm text-ink3">{sub}</span></span>
        <ol className="flex items-center gap-1 @max-[720px]/app:order-last @max-[720px]/app:w-full @max-[720px]/app:justify-between">
          {steps.map(([id, label], i) => (
            <li key={id} className="flex items-center gap-1">
              {i > 0 && <span className={cx('h-px w-6 @max-[900px]/app:w-3 @max-[720px]/app:hidden', i <= at ? 'bg-allow' : 'bg-line2')} />}
              <button type="button" onClick={() => onGo(i)} aria-current={i === at ? 'step' : undefined} className={cx('flex h-8 items-center gap-2 rounded-lg px-2 whitespace-nowrap @max-[720px]/app:gap-1.5 @max-[720px]/app:px-1', i === at ? 'font-semibold' : 'text-ink3 hover:bg-sunken')}>
                <span className={cx('num grid size-5 place-items-center rounded-full text-xs font-semibold', i < at ? 'bg-allow text-surface' : i === at ? 'bg-brand text-white' : 'border border-line2')}>{i < at ? <Check size={12} strokeWidth={3} /> : i + 1}</span>{label}
              </button>
            </li>
          ))}
        </ol>
        {next}
      </header>
      <div ref={pane} className="scroll min-h-0 flex-1 [scrollbar-gutter:stable]">
        {note && <p role="note" className="border-b border-line bg-brandwash px-6 py-2 text-sm text-ink2">{note}</p>}
        {children}
      </div>
    </div>
  );
}

/** One part of a draft: its value on one line, and everything to change it opening in place. */
export function Fold({ icon: Icon, title, value, status, open, onToggle, action = 'Change', children }: { icon?: LucideIcon; title: string; value?: ReactNode; status?: ReactNode; open: boolean; onToggle: () => void; action?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
    return () => window.clearTimeout(t);
  }, [open]);
  return (
    <div ref={box} className="scroll-my-4 border-b border-line">
      <button type="button" aria-expanded={open} onClick={onToggle} className="group flex min-h-14 w-full items-center gap-3 py-3 text-left">
        {Icon && <Icon size={16} className={cx('shrink-0 transition-colors', open ? 'text-brandink' : 'text-ink3')} />}
        <span className="w-[150px] shrink-0 font-medium @max-[720px]/app:w-auto">{title}</span>
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate text-ink2 @max-[720px]/app:hidden">{value}</span>
        <span className="ml-auto flex shrink-0 items-center gap-2">{status}<span className="text-sm font-medium text-brandink group-hover:underline">{open ? (action === 'Change' ? 'Done' : 'Close') : action}</span><ChevronDown size={16} className={cx('text-ink3 transition-transform duration-200', open && 'rotate-180')} /></span>
      </button>
      <div className="fold" data-open={open} inert={!open}><div className="min-h-0 overflow-hidden"><div className="pt-1 pb-6 pl-7 @max-[720px]/app:pl-0">{children}</div></div></div>
    </div>
  );
}

/** One choice with a few answers, already answered: a click changes it, nothing has to be opened. */
export function Choice({ icon: Icon, title, options, value, onChange }: { icon?: LucideIcon; title: string; options: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-3">
      {Icon && <Icon size={16} className="shrink-0 text-ink3" />}
      <span className="w-[150px] shrink-0 font-medium @max-[720px]/app:w-auto @max-[720px]/app:flex-1">{title}</span>
      <span className="flex flex-wrap gap-2 @max-[720px]/app:basis-full" role="radiogroup" aria-label={title}>{options.map((o, j) => <button key={o} type="button" role="radio" aria-checked={value === j} onClick={() => onChange(j)} className={cx('min-h-8 rounded-lg border px-3 text-left text-sm transition-colors', value === j ? 'border-brand bg-brandwash font-medium' : 'border-line2 text-ink2 hover:bg-sunken')}>{o}</button>)}</span>
    </div>
  );
}

export const TWO_COLS = 'mx-auto grid max-w-[1160px] grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-12 px-8 pt-8 pb-14 @max-[1180px]/app:grid-cols-1 @max-[720px]/app:px-4 @max-[720px]/app:pt-5';

export type CheckRow = [ok: boolean, what: string, detail: ReactNode];
export function Checks({ rows }: { rows: CheckRow[] }) {
  return <ul className="border-t border-line">{rows.map(([ok, t, s]) => <li key={t} className="flex items-center gap-4 border-b border-line py-3"><span className={cx('grid size-7 shrink-0 place-items-center rounded-full', ok ? 'bg-allowwash text-allow' : 'bg-neverwash text-never')}>{ok ? <Check size={16} strokeWidth={2.6} /> : <X size={16} strokeWidth={2.6} />}</span><span className="font-medium">{t}</span><span className="num ml-auto text-right text-ink2">{s}</span></li>)}</ul>;
}

/** What happens after "send": people sign, then it starts small. */
export function StartPlan({ steps, signers, sent, title = 'How it starts', children }: { steps: [string, string][]; signers: string[][]; sent: boolean; title?: string; children: ReactNode }) {
  return (
    <Panel className="h-fit rounded-2xl px-6 pt-5 pb-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <ol className="mt-4">{steps.map(([t, s], i) => (
        <li key={t} className="relative flex gap-4 pb-5 last:pb-0">
          {i < steps.length - 1 && <span className="absolute top-7 bottom-0 left-[13px] w-px bg-line2" />}
          <span className={cx('num relative grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold', i === 0 && sent ? 'bg-askwash text-ask' : i === 0 ? 'bg-brand text-white' : 'border border-line2 bg-card text-ink3')}>{i === 0 && sent ? <Clock size={14} /> : i + 1}</span>
          <div className="min-w-0 flex-1"><p className="leading-7 font-medium">{t}</p><p className="text-ink2">{s}</p>
            {i === 0 && <ul className="mt-3 space-y-2">{signers.map(([p, r]) => <li key={p} className="flex items-center gap-3"><Person name={p} size={26} />{p}<span className="text-sm text-ink3">{r}</span>{sent && <Badge tone="ask" className="ml-auto">Waiting</Badge>}</li>)}</ul>}
          </div>
        </li>
      ))}</ol>
      <div className="mt-6 border-t border-line pt-5">{children}</div>
    </Panel>
  );
}
