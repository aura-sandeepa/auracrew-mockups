import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, CircleCheck, Search, type LucideIcon } from 'lucide-react';
import { agentById, type Agent } from '../data';
import { LOGOS } from '../logos';
import { Seal } from './Seal';
import { forgetLast, undoLast, useNeeds, type Gateway } from './needs';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export type Tone = 'neutral' | 'brand' | 'allow' | 'ask' | 'never' | 'info';
const TONES: Record<Tone, string> = {
  neutral: 'bg-ink/7 text-ink2',
  brand: 'bg-brandwash text-brandink',
  allow: 'bg-allowwash text-allow',
  ask: 'bg-askwash text-ask',
  never: 'bg-neverwash text-never',
  info: 'bg-infowash text-info',
};

export function Badge({ tone = 'neutral', icon: Icon, className, children }: { tone?: Tone; icon?: LucideIcon; className?: string; children: ReactNode }) {
  return (
    <span className={cx('inline-flex h-[22px] shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap', TONES[tone], className)}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brandhover disabled:bg-ink/8 disabled:text-ink3',
  secondary: 'border border-line2 bg-surface text-ink hover:bg-sunken disabled:border-line disabled:bg-surface disabled:text-ink3',
  ghost: 'text-ink2 hover:bg-select hover:text-ink disabled:bg-transparent disabled:text-ink3',
  danger: 'border border-line2 bg-surface text-never hover:bg-neverwash',
} as const;

export function Button({
  variant = 'secondary', size = 'md', icon: Icon, children, className, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; size?: 'sm' | 'md'; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ',
        size === 'sm' ? 'h-7 px-3 text-sm' : 'h-9 px-4 text-base',
        VARIANTS[variant], className,
      )}
      {...rest}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}

export function LinkButton({ to, variant = 'secondary', icon: Icon, children }: { to: string; variant?: keyof typeof VARIANTS; icon?: LucideIcon; children: ReactNode }) {
  return (
    <Link to={to} className={cx('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-4 font-medium whitespace-nowrap transition-colors', VARIANTS[variant])}>
      {Icon && <Icon size={16} />}
      {children}
    </Link>
  );
}

export function IconButton({ icon: Icon, label, onClick, active }: { icon: LucideIcon; label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={cx('grid size-8 shrink-0 place-items-center rounded-lg transition-colors hover:bg-select hover:text-ink', active ? 'bg-select text-ink' : 'text-ink3')}>
      <Icon size={16} />
    </button>
  );
}

/** `first`: a dialog puts the cursor here when it opens, so typing works at once. */
export function SearchField({ placeholder, value, onChange, className, first }: { placeholder: string; value?: string; onChange?: (v: string) => void; className?: string; first?: boolean }) {
  return (
    <label className={cx('flex h-9 items-center gap-2 rounded-lg border border-line2 bg-surface px-3 text-ink3 focus-within:border-brand', className)}>
      <Search size={16} className="shrink-0" />
      <input value={value} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} aria-label={placeholder} data-first={first || undefined}
        className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-ink3" />
    </label>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label, size = 'md' }: {
  options: { value: T; label: ReactNode; title?: string }[]; value: T; onChange: (v: T) => void; label: string; size?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-lg bg-ink/6 p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} aria-label={o.title} title={o.title} onClick={() => onChange(o.value)}
          className={cx('inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors',
            size === 'sm' ? 'h-7 px-3 text-sm' : 'h-8 px-3 text-sm',
            value === o.value ? 'bg-raised text-ink shadow-[0_1px_2px_rgb(24_28_37/0.14)]' : 'text-ink3 hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ items, value, onChange }: { items: { id: string; label: string; count?: number; /** How many things wait for you here. */ alert?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="scroll flex gap-5 [scrollbar-width:none]">
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === value} onClick={() => onChange(t.id)}
          className={cx('relative h-10 shrink-0 font-medium whitespace-nowrap transition-colors', t.id === value ? 'text-ink' : 'text-ink3 hover:text-ink')}>
          {t.label}
          {t.count !== undefined && <span className="num ml-1.5 text-xs text-ink3">{t.count}</span>}
          {!!t.alert && <span title={`${t.alert} need attention`} className="num ml-1.5 inline-block rounded-md bg-askwash px-1.5 text-xs leading-[18px] font-semibold text-ask">{t.alert}</span>}
          {t.id === value && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand" />}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange?: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange?.(!on)}
      className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line2')}>
      <span className={cx('absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform', on && 'translate-x-4')} />
    </button>
  );
}

/** On a narrow screen the details sit below or above the list. Call `reveal` after a choice to bring them into view. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const reveal = () => requestAnimationFrame(() => {
    const el = ref.current, box = el?.closest('.scroll')?.getBoundingClientRect();
    if (!el || !box) return;
    const { top } = el.getBoundingClientRect();
    if (top < box.top || top > box.bottom - 160) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  return [ref, reveal] as const;
}

export function useToggle(initial: boolean) {
  const [on, set] = useState(initial);
  return { on, onChange: set };
}

export function Checkbox({ on, label }: { on: boolean; label: string }) {
  return (
    <span role="img" aria-label={label} className={cx('grid size-4 shrink-0 place-items-center rounded-[5px]', on ? 'bg-brand text-white' : 'border border-line2')}>
      {on && <Check size={12} strokeWidth={3} />}
    </span>
  );
}

/** People are grey and agents are coloured, so the two never get mixed up. */
export function Person({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <span title={name} aria-label={name} role="img" className="grid shrink-0 place-items-center rounded-full font-semibold text-ink2"
      style={{ width: size, height: size, fontSize: size * 0.38, background: 'color-mix(in oklab, var(--ink) 13%, var(--surface))' }}>
      {name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
    </span>
  );
}

/** Connector tile: the brand's own mark where there is one, letters for the bank's own systems. */
export function AppTile({ of, size = 32 }: { of: { code: string; hue: number; logo?: string }; size?: number }) {
  const { code, hue } = of, logo = of.logo ? LOGOS[of.logo] : undefined;
  if (logo) return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-lg border border-black/10 bg-white" style={{ width: size, height: size, color: logo.c ?? '#000' }}>
      <svg viewBox={logo.v} width={size * 0.64} height={size * 0.64} fill="currentColor" dangerouslySetInnerHTML={{ __html: logo.b }} />
    </span>
  );
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-lg font-semibold tracking-tight"
      style={{ width: size, height: size, fontSize: size * 0.36, color: `oklch(var(--seal-l) 0.12 ${hue})`, background: `color-mix(in oklab, oklch(var(--seal-l) 0.12 ${hue}) 14%, var(--surface))` }}>
      {code}
    </span>
  );
}

export function AgentName({ id, size = 24, sub }: { id: string; size?: number; sub?: string }) {
  const a = agentById(id);
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Seal name={a.name} hue={a.hue} size={size} working={a.status === 'working'} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{a.name}</span>
        {sub && <span className="block truncate text-sm text-ink3">{sub}</span>}
      </span>
    </span>
  );
}

/** Signature element: how much authority an agent holds, at a glance. */
export function MandateStrip({ mandate, legend = false, height = 6 }: { mandate: Agent['mandate']; legend?: boolean; height?: number }) {
  const { alone, ask, never } = mandate;
  const total = alone + ask + never;
  const text = `${alone} alone, ${ask} ask first, ${never} never`;
  return (
    <div className="min-w-0">
      <div role="img" aria-label={`Mandate: ${text}`} title={text} className="flex w-full gap-0.5">
        {([['auth-alone', alone], ['auth-ask', ask], ['auth-never', never]] as const).map(([c, n]) =>
          n > 0 && <span key={c} className={cx(c, 'rounded-[2px]')} style={{ height, flexGrow: n / total, flexBasis: 0, minWidth: 5 }} />)}
      </div>
      {legend && (
        <div className="num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink2">
          <LegendKey c="auth-alone">{alone} alone</LegendKey>
          <LegendKey c="auth-ask">{ask} ask first</LegendKey>
          <LegendKey c="auth-never">{never} never</LegendKey>
        </div>
      )}
    </div>
  );
}
export function LegendKey({ c, children }: { c: string; children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5"><span className={cx(c, 'size-2.5 rounded-[3px]')} />{children}</span>;
}

const RISKS = ['Low', 'Medium', 'High'];
/** Risk is a class an agent is put in, not something that went wrong, so it is never red. */
export function Risk({ level, word = false }: { level: Agent['risk']; word?: boolean }) {
  return (
    <Badge className="gap-1.5!">
      <span aria-hidden="true" className="flex items-end gap-0.5">{RISKS.map((r, i) => <span key={r} className={cx('w-[3px] rounded-[1px]', i <= RISKS.indexOf(level) ? 'bg-ink' : 'bg-line2')} style={{ height: 4 + i * 3 }} />)}</span>
      {level}{word && ' risk'}
    </Badge>
  );
}

/** `at` marks a status that may no longer be true: hollow dot, and the time it was seen. */
export function Status({ status, at }: { status: Agent['status']; at?: string }) {
  const map = { working: ['bg-allow', 'Working'], waiting: ['bg-ask', 'Waiting on you'], idle: ['bg-line2', 'Idle'], paused: ['bg-never', 'Paused'], draft: ['bg-line2', 'Draft'] } as const;
  const [dot, label] = map[status];
  return <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-ink2"><span className={cx('size-1.5 rounded-full', at ? 'border border-ink3' : dot)} />{at ? <span className="num text-ink3">{label} at {at}</span> : label}</span>;
}

export function Page({ title, sub, actions, tabs, children, wide }: { title: string; sub?: ReactNode; actions?: ReactNode; tabs?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className={cx('mx-auto px-8 pt-8 pb-14 @max-[720px]/app:px-4 @max-[720px]/app:pt-5', !wide && 'max-w-[1160px]')}>
        <header className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            <h1 className="text-title font-semibold text-balance">{title}</h1>
            {sub && <p className="mt-1 max-w-[84ch] text-balance text-ink3">{sub}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 @max-[720px]/app:shrink">{actions}</div>}
        </header>
        {tabs && <div className="mb-5 border-b border-line">{tabs}</div>}
        {children}
      </div>
    </div>
  );
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A tab stays as you left it: once opened it is kept and only hidden, so changes you have not sent are still there when you come back. */
export function TabPanes({ value, panes }: { value: string; panes: Record<string, ReactNode> }) {
  const [seen, setSeen] = useState([value]);
  if (!seen.includes(value)) setSeen([...seen, value]);
  return <>{Object.entries(panes).map(([id, pane]) => (id === value || seen.includes(id)) && <div key={id} role="tabpanel" hidden={id !== value}>{pane}</div>)}</>;
}

/** One way to save, on every screen: changes collect here and go to a second person. */
export function ReviewBar({ changes, label, note = 'Live when a second person signs.', sent, onSend, onBack, onUndo }: { changes: number; label?: string; note?: string; sent: boolean; onSend: () => void; onBack: () => void; onUndo: () => void }) {
  if (!changes) return null;
  return (
    <div role="status" className="rise sticky bottom-4 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-line2 bg-surface px-4 py-3 shadow-pop">
      {sent ? <><CircleCheck size={20} className="shrink-0 text-allow" /><span className="min-w-0 flex-1 font-medium">Sent to Anders Rehn</span><Button size="sm" onClick={onBack}>Take it back</Button></>
        : <><span className="min-w-0 flex-1 basis-56"><b className="font-medium">{label ?? (changes === 1 ? '1 change.' : `${changes} changes.`)}</b> <span className="text-ink2">{note}</span></span><Button size="sm" variant="primary" onClick={onSend}>Send for review</Button><Button size="sm" onClick={onUndo}>Undo</Button></>}
    </div>
  );
}

/** What waits for you in a gateway, at the top of its first tab. One row each, answered in place. */
export function Needs({ at, children, className }: { at: Gateway; children: ReactNode; className?: string }) {
  useEffect(() => forgetLast, []);
  const rows = (Array.isArray(children) ? children : [children]).some(Boolean), last = useNeeds().last(at);
  if (!rows && !last) return null;
  return (
    <Section title={rows ? 'Needs attention' : 'Nothing needs you'} className={className}>
      <ul className="overflow-hidden rounded-xl border border-line2 bg-card [&>li+li]:border-t [&>li+li]:border-line">{children}<Settled at={at} /></ul>
    </Section>
  );
}
export function Need({ mark, title, note, sub, children }: { mark: ReactNode; title: ReactNode; note?: ReactNode; sub: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4">
      {mark}
      <div className="min-w-0 flex-1 basis-64"><p><span className="font-semibold">{title}</span>{note && <> <span className="ml-1 font-medium text-ask @max-[720px]/app:ml-0 @max-[720px]/app:block">{note}</span></>}</p><div className="text-ink2">{sub}</div></div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}
/** The last answer, said back where the row was, with a way to take it back. */
export function Settled({ at }: { at: Gateway }) {
  const last = useNeeds().last(at);
  return last ? <li role="status" className="rise flex flex-wrap items-center gap-3 px-4 py-3"><CircleCheck size={18} className="shrink-0 text-allow" /><span className="min-w-0 flex-1 text-ink2">{last.text}</span>{last.undo && <Button size="sm" variant="ghost" onClick={undoLast}>Undo</Button>}</li> : null;
}

export function Panel({ children, className, ref }: { children: ReactNode; className?: string; ref?: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={cx('rounded-xl border border-line bg-card', className)}>{children}</div>;
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex items-center gap-0.5 text-sm font-medium text-brandink hover:underline">{children}<ChevronRight size={14} /></Link>;
}

/** Column numbers start at 1. `right` lines numbers up on the right; `wide` columns are left out on a phone. */
export const tableCols = (right: number[] = [], wide: number[] = []) => [...right.map((n) => `col-r${n}`), ...wide.map((n) => `col-w${n}`), wide.length && '@max-[720px]/app:min-w-0'].filter(Boolean).join(' ');
export function Table({ head, children, cols, right, wide }: { head: ReactNode[]; children: ReactNode; cols?: string[]; right?: number[]; wide?: number[] }) {
  return (
    <Panel className="scroll">
      <table className={cx('w-full min-w-[720px] border-collapse text-left [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle', tableCols(right, wide))}>
        {cols && <colgroup>{cols.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>}
        <thead><tr>{head.map((h, i) => <th key={i} className="h-10 px-4 text-sm font-medium whitespace-nowrap text-ink3">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </Panel>
  );
}

export function Stat({ label, value, delta, good }: { label: string; value: string; delta?: string; good?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-sm text-ink3">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-2">
        <span className="text-3xl leading-7 font-semibold">{value}</span>
        {delta && <span className={cx('num text-sm font-medium', good === undefined ? 'text-ink3' : good ? 'text-allow' : 'text-never')}>{delta}</span>}
      </div>
    </div>
  );
}
