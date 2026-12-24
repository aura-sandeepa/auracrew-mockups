import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { Maximize, Minus, Moon, Play, Plus, Sun } from 'lucide-react';
import { App } from './App';
import { FLOWS, type Frame } from './screens';
import { cx } from './ui/kit';
import { BoardContext, useTheme } from './ui/Shell';

const GAP = 120, ROW = 1180, HEAD = 170;
interface Placed extends Frame { id: string; flow: number; x: number; y: number; w: number; h: number }
const PLACED: Placed[] = FLOWS.flatMap((f, fi) => {
  let x = 0;
  return f.frames.map((fr, i) => {
    const w = fr.w ?? 1440, h = fr.h ?? 900;
    const p = { ...fr, id: `${fi}-${i}`, flow: fi, x, y: fi * ROW, w, h };
    x += w + GAP;
    return p;
  });
});

/** One screen, rendered live. It mounts when it first comes near the viewport and then stays. */
const Screen = memo(function Screen({ path }: { path: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} inert className="h-full w-full">
      {seen && <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>}
    </div>
  );
});

export function Board() {
  const vp = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 60, y: 90, z: 0.34 });
  const [sel, setSel] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const { dark, toggle } = useTheme();
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const zoomAt = useCallback((factor: number, atX?: number, atY?: number) => {
    const r = vp.current!.getBoundingClientRect();
    const px = atX ?? r.width / 2, py = atY ?? r.height / 2;
    setView((v) => {
      const z = Math.min(1.5, Math.max(0.06, v.z * factor)), k = z / v.z;
      return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  const fit = useCallback((boxes: Placed[]) => {
    const r = vp.current!.getBoundingClientRect();
    const x0 = Math.min(...boxes.map((b) => b.x)), y0 = Math.min(...boxes.map((b) => b.y)) - (boxes.length > 1 ? HEAD : 40);
    const x1 = Math.max(...boxes.map((b) => b.x + b.w)), y1 = Math.max(...boxes.map((b) => b.y + b.h));
    const z = Math.min(1, (r.width - 80) / (x1 - x0), (r.height - 80) / (y1 - y0));
    setView({ z, x: (r.width - (x1 - x0) * z) / 2 - x0 * z, y: (r.height - (y1 - y0) * z) / 2 - y0 * z });
  }, []);

  // React attaches wheel listeners as passive, so preventDefault needs a native one.
  useEffect(() => {
    const el = vp.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top);
      else setView((v) => ({ ...v, x: v.x - (e.shiftKey ? e.deltaY : e.deltaX), y: v.y - (e.shiftKey ? 0 : e.deltaY) }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const px = 1 / view.z; // one screen pixel, in board units

  return (
    <BoardContext.Provider value={true}>
      <div className="flex h-full">
        <aside className="flex w-[248px] shrink-0 flex-col border-r border-line bg-surface max-md:hidden">
          <div className="px-5 pt-5 pb-4">
            <img src={import.meta.env.BASE_URL + (dark ? "logo-white.svg" : "logo-purple.svg")} alt="AuraCrew" className="h-8" />
            <h1 className="mt-4 text-lg font-semibold">New UX for banking agents</h1>
            <p className="text-ink3">{PLACED.length} screens, all mock data</p>
            <a href={import.meta.env.BASE_URL + "home"} className="mt-3 flex h-9 items-center justify-center gap-2 rounded-lg bg-brand font-medium text-white hover:bg-brandhover"><Play size={14} fill="currentColor" />Open the prototype</a>
          </div>
          <div className="scroll min-h-0 flex-1 border-t border-line px-3 py-3">
            {FLOWS.map((f, fi) => (
              <div key={f.name} className="mb-3">
                <button type="button" onClick={() => { setSel(null); fit(PLACED.filter((p) => p.flow === fi)); }} className="h-7 w-full rounded-md px-2 text-left font-semibold hover:bg-canvas">{f.name}</button>
                {PLACED.filter((p) => p.flow === fi).map((p) => (
                  <button key={p.id} type="button" onClick={() => { setSel(p.id); fit([p]); }} className={cx('block h-7 w-full truncate rounded-md px-2 text-left hover:bg-canvas', sel === p.id ? 'bg-brandwash text-brandink' : 'text-ink2')}>{p.name}</button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <div ref={vp} className={cx('board relative min-w-0 flex-1 overflow-hidden bg-canvas select-none', moving ? 'cursor-grabbing' : 'cursor-grab')}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button,a')) return;
            drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
            e.currentTarget.setPointerCapture(e.pointerId);
            setMoving(true);
          }}
          onPointerMove={(e) => { const d = drag.current; if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y })); }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            setMoving(false);
            if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
            const r = vp.current!.getBoundingClientRect(), bx = (e.clientX - r.left - view.x) / view.z, by = (e.clientY - r.top - view.y) / view.z;
            setSel(PLACED.find((p) => bx >= p.x && bx <= p.x + p.w && by >= p.y && by <= p.y + p.h)?.id ?? null);
          }}
          onDoubleClick={() => { const f = PLACED.find((p) => p.id === sel); if (f) window.location.href = import.meta.env.BASE_URL + f.path.slice(1); }}>
          <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
            {FLOWS.map((f, fi) => (
              <div key={f.name} className="absolute text-6xl leading-[52px] font-medium whitespace-nowrap" style={{ top: fi * ROW - HEAD, left: 0 }}>
                {f.name}<span className="ml-6 text-title tracking-normal text-ink3">{f.note}</span>
              </div>
            ))}
            {PLACED.map((p) => (
              <div key={p.id} className="absolute" style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>
                <div className={cx('absolute bottom-full left-0 origin-bottom-left pb-1.5 text-xs font-medium whitespace-nowrap', sel === p.id ? 'text-brandink' : 'text-ink2')} style={{ transform: `scale(${Math.min(px, 4)})` }}>
                  {p.name}{sel === p.id && <a href={p.path} className="ml-2 underline">Open</a>}
                </div>
                <div className={cx('h-full w-full overflow-hidden bg-surface', p.w < 500 && 'rounded-[40px]')} style={{ boxShadow: sel === p.id ? `0 0 0 ${2 * px}px var(--brand)` : `0 0 0 ${px}px var(--line2)` }}>
                  <Screen path={p.path} />
                </div>
              </div>
            ))}
          </div>

          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-pop">
            <BarButton label="Zoom out" onClick={() => zoomAt(1 / 1.3)}><Minus size={16} /></BarButton>
            <span className="num w-12 text-center text-sm font-medium">{Math.round(view.z * 100)}%</span>
            <BarButton label="Zoom in" onClick={() => zoomAt(1.3)}><Plus size={16} /></BarButton>
            <BarButton label="Show all screens" onClick={() => { setSel(null); fit(PLACED); }}><Maximize size={16} /></BarButton>
            <BarButton label={dark ? 'Use light theme' : 'Use dark theme'} onClick={toggle}>{dark ? <Sun size={16} /> : <Moon size={16} />}</BarButton>
          </div>
        </div>
      </div>
    </BoardContext.Provider>
  );
}

function BarButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-8 place-items-center rounded-lg text-ink2 hover:bg-canvas hover:text-ink">{children}</button>;
}
