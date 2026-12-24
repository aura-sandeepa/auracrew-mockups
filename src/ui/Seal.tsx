import { memo } from 'react';

/** Stable hash, so the same name always draws the same seal. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const cache = new Map<string, string[]>();

function rosette(seed: string, layers: number): string[] {
  const key = `${seed}:${layers}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const h = hash(seed);
  // Lobes give each seal its outline, the finer wave gives the interlaced lines.
  const lobes = 3 + (h % 6);
  const notch = 0.1 + ((h >>> 5) % 5) / 50;
  const waves = lobes * (2 + ((h >>> 9) % 2));
  const depth = 0.16 + ((h >>> 13) % 4) / 40;
  const turn = ((h >>> 17) % 60) / 10;
  const out: string[] = [];
  for (let l = 0; l < layers; l++) {
    const phase = (l / layers) * Math.PI * 2;
    let d = '';
    for (let i = 0; i <= 180; i++) {
      const t = (i / 180) * Math.PI * 2;
      const r = 46 * (1 - notch + notch * Math.cos(lobes * t + turn)) * (1 - depth + depth * Math.cos(waves * t + phase));
      d += `${i ? 'L' : 'M'}${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`;
    }
    out.push(`${d}Z`);
  }
  cache.set(key, out);
  return out;
}

/** The agent's mark: a banknote-style guilloché drawn from its name. `ghost` is a seal not yet given to anyone. */
export const Seal = memo(function Seal({
  name, hue = 0, size = 32, working = false, ghost = false,
}: { name: string; hue?: number; size?: number; working?: boolean; ghost?: boolean }) {
  const layers = size < 30 ? 2 : size < 60 ? 4 : 10;
  const stroke = size < 30 ? 5 : size < 60 ? 2.2 : 0.9;
  const color = ghost ? 'var(--line2)' : `oklch(var(--seal-l) var(--seal-c) ${hue})`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="shrink-0">
      {ghost ? <circle cx="50" cy="50" r="49" fill="none" stroke={color} strokeWidth={100 / size} strokeDasharray={`${400 / size} ${300 / size}`} />
        : <circle cx="50" cy="50" r="50" style={{ fill: `color-mix(in oklab, ${color} 13%, var(--surface))` }} />}
      <g className={working ? 'seal-working' : undefined} style={{ stroke: color, fill: 'none', strokeWidth: stroke, strokeLinejoin: 'round' }}>
        {rosette(name, layers).map((d, i) => <path key={i} d={d} />)}
      </g>
      {!ghost && <circle cx="50" cy="50" r={size < 30 ? 9 : 6} style={{ fill: color }} />}
    </svg>
  );
});
