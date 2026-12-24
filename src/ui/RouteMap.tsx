import { useEffect, useRef, useState } from 'react';
import { CircleStop } from 'lucide-react';
import { agentById } from '../data';
import { backTo, groupsOf, type FlowIdea, type FlowStep } from '../flows';
import { KIND } from '../screens/SmartFlows';
import { cx } from './kit';
import { Seal } from './Seal';

/** Lower-case the first letter, but leave names such as KYC alone. */
export const low = (s: string) => s.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
export const when = (s: string) => low(s.replace(/^only (when )?/i, ''));

/** Agents are round seals, everything else is a square. A dashed seal is an agent nobody has made yet. */
export function Mark({ s, f, size = 36 }: { s: FlowStep; f: FlowIdea; size?: number }) {
  if (s.kind === 'agent') {
    const a = s.by === 'new' ? f.needs : s.by ? agentById(s.by) : undefined;
    return <Seal ghost={!a} name={a?.name ?? s.title} hue={a?.hue} size={size} />;
  }
  const { icon: Icon, tint } = KIND[s.kind];
  return <span className={cx('grid shrink-0 place-items-center rounded-lg', tint)} style={{ width: size, height: size }}><Icon size={size < 28 ? 12 : 16} /></span>;
}

const H = 46, GAP = 24, SIDE = 20;

/**
 * The route as a picture. Steps in one row run at the same time, a line around a step means it can be skipped,
 * and a line up the left side goes back. The same route as the list, so both always agree.
 */
export function RouteMap({ route, flow, max = 380, sel, onSel }: { route: FlowStep[]; flow: FlowIdea; max?: number; sel?: string; onSel?: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(max);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setW(Math.min(max, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, [max]);
  const rows = groupsOf(route), mid = w / 2, one = Math.min(248, w - 2 * SIDE - 24);
  const top = (r: number) => r * (H + GAP);
  const place = (r: number, k: number) => {
    const n = rows[r].length;
    if (n === 1) return { x: mid - one / 2, w: one };
    const each = (w - 2 * SIDE - (n - 1) * 8) / n;
    return { x: SIDE + k * (each + 8), w: each };
  };
  const lines: string[] = [], backs: { d: string; x: number; y: number }[] = [];
  rows.forEach((g, r) => {
    const y = top(r), end = y + H, half = GAP / 2;
    if (r > 0) lines.push(`M${mid} ${y - half}V${y - (g.length > 1 ? half : 0)}`);
    lines.push(`M${mid} ${end + (g.length > 1 ? half : 0)}V${end + half}`);
    if (g.length > 1) {
      const xs = g.map((_, k) => { const p = place(r, k); return p.x + p.w / 2; });
      for (const e of [y - half, end + half]) lines.push(`M${xs[0]} ${e}H${xs[xs.length - 1]}`);
      xs.forEach((x) => lines.push(`M${x} ${y - half}V${y}`, `M${x} ${end}V${end + half}`));
    } else if (g[0].when !== undefined && r > 0) {
      const x = mid + one / 2 + 14;
      lines.push(`M${mid} ${y - half}H${x - 6}Q${x} ${y - half} ${x} ${y - half + 6}V${end + half - 6}Q${x} ${end + half} ${x - 6} ${end + half}H${mid}`);
    }
    g.forEach((s, k) => {
      const to = backTo(route, route.indexOf(s));
      if (to < 0) return;
      const q = rows.findIndex((x) => x.includes(route[to])), from = place(r, k), at = place(q, rows[q].indexOf(route[to]));
      const x = 7, y1 = y + H / 2, y2 = top(q) + H / 2;
      backs.push({ d: `M${from.x} ${y1}H${x + 6}Q${x} ${y1} ${x} ${y1 - 6}V${y2 + 6}Q${x} ${y2} ${x + 6} ${y2}H${at.x - 5}`, x: at.x, y: y2 });
    });
  });
  const height = top(rows.length) + 4;
  return (
    <div ref={box} className="w-full">
      <div className="relative mx-auto" style={{ width: w, height }}>
        <svg aria-hidden="true" width={w} height={height} className="absolute inset-0" fill="none" strokeWidth={1.5}>
          <g className="stroke-line2">{lines.map((d, i) => <path key={i} d={d} />)}</g>
          {backs.map((b, i) => <g key={i}><path d={b.d} className="stroke-info" strokeDasharray="4 3" /><path d={`M${b.x - 1} ${b.y}l-6 -4v8z`} className="fill-info" /></g>)}
          <circle cx={mid} cy={top(rows.length) - GAP / 2 + 4} r={4} className="fill-ink3" />
        </svg>
        {rows.map((g, r) => g.map((s, k) => {
          const p = place(r, k), small = p.w < 126, Tag = onSel ? 'button' : 'div';
          return (
            <Tag key={s.id} title={`${s.title}. ${s.does}`} {...(onSel && { type: 'button' as const, onClick: () => onSel(s.id), 'aria-pressed': s.id === sel })}
              className={cx('absolute flex items-center gap-2 rounded-xl border bg-card px-2 text-left', s.id === sel ? 'border-brand ring-3 ring-brand/15' : 'border-line2', onSel && s.id !== sel && 'hover:border-ink3')} style={{ left: p.x, top: top(r), width: p.w, height: H }}>
              {!small && <Mark s={s} f={flow} size={26} />}
              <span className="min-w-0 flex-1 text-xs leading-[15px]">
                {s.when !== undefined && <span className="block truncate text-info">If {when(s.when)}</span>}
                <span className={cx('font-medium', s.when !== undefined ? 'block truncate' : 'line-clamp-2')}>{s.title || 'No name yet'}</span>
              </span>
              {s.stop && <CircleStop size={14} aria-label={s.stop} className={cx('shrink-0 text-never', small && 'absolute -top-1.5 -right-1.5 rounded-full bg-card')} />}
            </Tag>
          );
        }))}
      </div>
    </div>
  );
}

/** What the lines mean. */
export function RouteKey({ route }: { route: FlowStep[] }) {
  const items = [groupsOf(route).some((g) => g.length > 1) && 'Same row: at the same time', route.some((s) => s.when !== undefined) && 'Line around it: skipped if not needed', route.some((_, i) => backTo(route, i) > 0) && 'Dashed line: goes back', route.some((s) => s.stop) && 'Red: can stop here'].filter(Boolean);
  return items.length > 0 && <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-ink3">{items.map((x) => <li key={String(x)}>{x}</li>)}</ul>;
}
