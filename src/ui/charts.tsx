import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'];

/** Charts draw at their real width, so text keeps its size however wide the column is. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  useLayoutEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(([e]) => setW(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Tip({ x, w, children }: { x: number; w: number; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs whitespace-nowrap shadow-pop"
      style={{ left: `${(x / w) * 100}%`, transform: `translateX(${x > w * 0.65 ? 'calc(-100% - 10px)' : '10px'})` }}>
      {children}
    </div>
  );
}

export function Legend({ names }: { names: string[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink2">
      {names.map((n, i) => <span key={n} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: SERIES[i] }} />{n}</span>)}
    </div>
  );
}

/** Stacked columns, with optional markers for when an agent was changed. `authority` swaps the series colours for the mandate's own: solid when an agent acted alone, hatched when it asked. */
export function Columns({ labels, series, names, unit = '', height = 190, max, marks = {}, limit, authority }: {
  labels: string[]; series: number[][]; names: string[]; unit?: string; height?: number; max: number; marks?: Record<number, string>; limit?: { value: number; label: string }; authority?: ('alone' | 'ask')[];
}) {
  const hatch = `hatch-${useId()}`;
  const fill = (j: number) => (authority ? (authority[j] === 'ask' ? `url(#${hatch})` : 'var(--allow)') : SERIES[j]);
  const [hover, setHover] = useState<number | null>(null);
  const [ref, W] = useWidth();
  const L = 34, B = 24, T = 18;
  const H = height, ph = H - B - T, slot = (W - L) / labels.length, bw = Math.min(24, slot * 0.62);
  const y = (v: number) => T + ph - (v / max) * ph;
  const every = Math.ceil(labels.length / 8);
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${names.join(', ')} by period`}>
        <defs><pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--askwash)" /><rect width="2.6" height="5" fill="var(--ask)" /></pattern></defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" />
            <text x={L - 8} y={y(max * f) + 4} textAnchor="end" fontSize="12" fill="var(--ink3)">{(max * f).toLocaleString('en')}</text>
          </g>
        ))}
        {labels.map((l, i) => {
          let acc = 0;
          const x = L + slot * i + (slot - bw) / 2;
          const top = series.reduce((k, s, j) => (s[i] > 0 ? j : k), 0);
          return (
            <g key={i} opacity={hover === null || hover === i ? 1 : 0.45}>
              {series.map((s, j) => {
                const y1 = y(acc), y0 = y((acc += s[i]));
                const h = Math.max(0, y1 - y0 - (j < top ? 2 : 0));
                const r = j === top ? Math.min(4, h) : 0;
                return h > 0 && <path key={j} fill={fill(j)} d={`M${x} ${y0 + h}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + bw - r}Q${x + bw} ${y0} ${x + bw} ${y0 + r}V${y0 + h}Z`} transform={j < top ? 'translate(0 2)' : undefined} />;
              })}
              {marks[i] && <g><line x1={x + bw / 2} x2={x + bw / 2} y1={T - 4} y2={y(acc) - 4} stroke="var(--ink3)" /><circle cx={x + bw / 2} cy={T - 8} r="4" fill="var(--ink2)" stroke="var(--surface)" strokeWidth="2" /></g>}
              {i % every === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--ink3)">{l}</text>}
              <rect x={L + slot * i} y={0} width={slot} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          );
        })}
        {limit && (
          <g><line x1={L} x2={W} y1={y(limit.value)} y2={y(limit.value)} stroke="var(--ink2)" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={W} y={y(limit.value) - 6} textAnchor="end" fontSize="12" fill="var(--ink2)">{limit.label}</text></g>
        )}
      </svg>
      {hover !== null && (
        <Tip x={L + slot * (hover + 0.5)} w={W}>
          <div className="font-medium">{labels[hover]}</div>
          {names.map((n, j) => <div key={n} className="num flex items-center gap-1.5 text-ink2"><span className={`size-2.5 rounded-[2px] ${authority ? `auth-${authority[j]}` : ''}`} style={authority ? undefined : { background: SERIES[j] }} />{n}<span className="ml-auto pl-3 text-ink">{series[j][hover].toLocaleString('en')}{unit}</span></div>)}
          {marks[hover] && <div className="mt-1 border-t border-line pt-1 text-ink2">{marks[hover]}</div>}
        </Tip>
      )}
    </div>
  );
}

export function LineChart({ labels, values, min, max, unit = '', height = 170, target }: { labels: string[]; values: number[]; min: number; max: number; unit?: string; height?: number; target?: { value: number; label: string } }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, W] = useWidth();
  const L = 40, R = 44, B = 24, T = 14, H = height, ph = H - B - T;
  const x = (i: number) => L + ((W - L - R) * i) / (values.length - 1);
  const y = (v: number) => T + ph - ((v - min) / (max - min)) * ph;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const last = values.length - 1, every = Math.ceil(labels.length / 7);
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Trend">
        {[min, (min + max) / 2, max].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--ink3)">{v}{unit}</text></g>)}
        {target && <g><line x1={L} x2={W - R} y1={y(target.value)} y2={y(target.value)} stroke="var(--ink2)" strokeWidth="1.5" strokeDasharray="6 4" /><text x={L + 6} y={y(target.value) - 6} fontSize="12" fill="var(--ink2)">{target.label}</text></g>}
        <path d={`${d}L${x(last)} ${y(min)}L${L} ${y(min)}Z`} fill="var(--s1)" opacity="0.1" />
        <path d={d} fill="none" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + ph} stroke="var(--line2)" />}
        <circle cx={x(hover ?? last)} cy={y(values[hover ?? last])} r="4.5" fill="var(--s1)" stroke="var(--surface)" strokeWidth="2" />
        {hover === null && <text x={x(last) + 9} y={y(values[last]) + 4} fontSize="12" fontWeight="600" fill="var(--ink)">{values[last]}{unit}</text>}
        {labels.map((l, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--ink3)">{l}</text>)}
        {values.map((_, i) => <rect key={i} x={x(i) - (W - L - R) / values.length / 2} y={0} width={(W - L - R) / values.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>
      {hover !== null && <Tip x={x(hover)} w={W}><span className="text-ink2">{labels[hover]}</span> <span className="num font-medium">{values[hover]}{unit}</span></Tip>}
    </div>
  );
}

export function BarRow({ label, value, max, display }: { label: ReactNode; value: number; max: number; display: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,170px)_1fr] items-center gap-3 py-1.5" title={display}>
      <span className="truncate">{label}</span>
      <span className="flex items-center gap-2">
        <span className="h-3 rounded-r-[4px] bg-s1" style={{ width: `${(value / max) * 78}%`, minWidth: 3 }} />
        <span className="num text-sm text-ink2">{display}</span>
      </span>
    </div>
  );
}

/** Tiny daily columns for a side panel. The last value is today. */
export function Spark({ values, height = 44, label }: { values: number[]; height?: number; label: string }) {
  const max = Math.max(...values, 1);
  return (
    <div role="img" aria-label={label} className="flex items-end gap-[3px]" style={{ height }}>
      {values.map((v, i) => <span key={i} className={`flex-1 rounded-t-[2px] ${i === values.length - 1 ? 'bg-brand' : 'bg-line2'}`} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} />)}
    </div>
  );
}
