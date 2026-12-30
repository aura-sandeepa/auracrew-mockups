import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, CircleCheck, Plus, RefreshCw, X } from 'lucide-react';
import { addOwn, AGENT_TOOLS, allTools, FOUND, JOBS, NEEDS, sourceOf, turnOn, useCatalog, type CatalogTool, type OwnKind, type ToolState } from '../catalog';
import { APPS, agentById } from '../data';
import { AppTile, Badge, Button, Checkbox, cx, SearchField, Segmented } from './kit';
import { Seal } from './Seal';

/** Where dialogs are drawn: on top of the whole app, also inside a board frame. The Shell sets it. */
export const OverlayContext = createContext<HTMLElement | null>(null);

export function Dialog({ label, onClose, children, wide }: { label: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const at = useContext(OverlayContext), box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>('[data-first]') ?? box.current)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); before?.focus({ preventScroll: true }); };
  }, [at]);
  if (!at) return null;
  return createPortal(
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()} className={cx('flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-pop outline-none', wide ? 'h-[680px] max-w-[720px]' : 'max-w-[460px]')}>{children}</div>
    </div>, at);
}
const Close = ({ onClose }: { onClose: () => void }) => <button type="button" aria-label="Close" onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink3 hover:bg-select hover:text-ink"><X size={16} /></button>;

export function ToolMark({ tool, size = 32 }: { tool: CatalogTool; size?: number }) {
  if (tool.app) return <AppTile of={APPS[tool.app]} size={size} />;
  const Icon = tool.icon!;
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-lg bg-ink/7 text-ink2" style={{ width: size, height: size }}><Icon size={size > 28 ? 16 : 14} /></span>;
}

/** Signing in to a system once gives every tool that comes with it. */
export function ConnectDialog({ app, onClose, onDone }: { app: string; onClose: () => void; onDone?: () => void }) {
  const [state, setState] = useState<'ask' | 'trying' | 'sent'>('ask');
  const a = APPS[app], tools = allTools().filter((x) => x.app === app);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const go = () => { setState('trying'); timer.current = window.setTimeout(() => { turnOn(app); onDone?.(); onClose(); }, 900); };
  return (
    <Dialog label={`Connect ${a.name}`} onClose={onClose}>
      <div className="scroll px-6 pt-5 pb-6">
        <div className="flex items-start gap-3"><AppTile of={a} size={40} /><div className="min-w-0 flex-1"><h2 className="text-xl leading-6 font-semibold">Connect {a.name}</h2><p className="text-ink3">{a.kind}</p></div><Close onClose={onClose} /></div>
        <h3 className="mt-5 mb-1 font-semibold">{tools.length === 1 ? 'The tool you get' : 'The tools you get'}</h3>
        <ul className="border-t border-line">{tools.map((x) => <li key={x.id} className="flex items-center gap-3 border-b border-line py-2"><span className="min-w-0 flex-1"><span className="block font-medium">{x.name}</span><span className="block text-sm text-ink3">{x.does}</span></span>{x.effect !== 'Reads' && <Badge>{x.effect}</Badge>}</li>)}</ul>
        {state === 'sent' ? <p role="status" className="mt-5 flex items-center gap-2 font-medium"><CircleCheck size={20} className="text-allow" />Sent to IT.</p> : <>
          <label className="mt-5 block text-sm text-ink3">{NEEDS[app] ?? 'Key'}<input defaultValue="example-for-the-mockup" className="mt-1 block h-9 w-full rounded-lg border border-line2 bg-surface px-3 font-mono text-sm text-ink outline-none focus:border-brand" /></label>
          <p className="mt-2 text-sm text-ink3">Kept by the Tool gateway. Agents never see it.</p>
          <div className="mt-5 flex gap-2"><Button variant="primary" className="flex-1" disabled={state === 'trying'} onClick={go}>{state === 'trying' ? <><RefreshCw size={16} className="animate-spin motion-reduce:animate-none" />Signing in</> : 'Connect'}</Button><Button disabled={state === 'trying'} onClick={() => setState('sent')}>Ask IT to do it</Button></div>
        </>}
      </div>
    </Dialog>
  );
}

/** The same sign-in on the row that needs it, so nobody leaves the screen they are on. */
export function ConnectInline({ app, onDone }: { app: string; onDone?: () => void }) {
  const [state, setState] = useState<'ask' | 'trying' | 'done' | 'gone' | 'sent'>('ask');
  // The tick takes the room the form had, however the form wrapped.
  const form = useRef<HTMLDivElement>(null), [tall, setTall] = useState(114);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Signed in, then a tick, then the panel folds away before the row counts as connected: nothing jumps.
  const after = (ms: number, f: () => void) => { timer.current = window.setTimeout(f, ms); };
  const go = () => { setTall(form.current?.offsetHeight ?? 114); setState('trying'); after(900, () => { setState('done'); after(800, () => { setState('gone'); after(260, () => { turnOn(app); onDone?.(); }); }); }); };
  if (state === 'sent') return <p role="status" className="flex items-center gap-2 text-sm font-medium"><CircleCheck size={16} className="text-allow" />Sent to IT.</p>;
  if (state === 'done' || state === 'gone') return <div className="fold" data-open={state === 'done'}><div className="min-h-0 overflow-hidden"><p role="status" style={{ height: tall }} className="flex items-center justify-center gap-2 rounded-xl bg-allowwash font-medium text-allow"><CircleCheck size={20} />{APPS[app].name} is connected</p></div></div>;
  return (
    <div ref={form} className="rise rounded-xl border border-line2 bg-surface p-3">
      <p className="text-sm font-medium">Connect {APPS[app].name}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label={NEEDS[app] ?? 'Key'} defaultValue="example-for-the-mockup" className="h-9 min-w-0 flex-1 basis-40 rounded-lg border border-line2 bg-card px-3 font-mono text-sm text-ink outline-none focus:border-brand" />
        <Button variant="primary" disabled={state === 'trying'} onClick={go}>{state === 'trying' ? <><RefreshCw size={16} className="animate-spin motion-reduce:animate-none" />Signing in</> : 'Connect'}</Button>
        <Button disabled={state === 'trying'} onClick={() => setState('sent')}>Ask IT</Button>
      </div>
      <p className="mt-1.5 text-sm text-ink3">{NEEDS[app] ?? 'Key'}. Agents never see it.</p>
    </div>
  );
}

/** Give an address, see what is behind it, take only what you need. */
export function AddOwn({ start, onClose }: { start: OwnKind; onClose: () => void }) {
  const [kind, setKind] = useState(start);
  const f = FOUND[kind];
  const [name, setName] = useState(f.name), [address, setAddress] = useState(f.address);
  const [state, setState] = useState<'ask' | 'looking' | 'found'>('ask');
  const [picked, setPicked] = useState<string[]>([]);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const swap = (k: OwnKind) => { setKind(k); setName(FOUND[k].name); setAddress(FOUND[k].address); };
  const look = () => { setState('looking'); timer.current = window.setTimeout(() => { setPicked(f.tools.filter((x) => x[2] === 'Reads').map((x) => x[0])); setState('found'); }, 900); };
  const input = 'mt-1 block h-9 w-full rounded-lg border border-line2 bg-surface px-3 text-ink outline-none focus:border-brand';
  return (
    <Dialog label="Add your own tools" onClose={onClose}>
      <div className="scroll px-6 pt-5 pb-6">
        <div className="flex items-center gap-3"><h2 className="flex-1 text-xl font-semibold">{state === 'found' ? `${f.tools.length} tools found` : 'Add your own tools'}</h2><Close onClose={onClose} /></div>
        {state === 'found' ? <>
          <p className="mt-1 text-ink3">Take only what you need.</p>
          <ul className="mt-4 border-t border-line">{f.tools.map(([n, does, effect]) => { const on = picked.includes(n); return <li key={n} className="border-b border-line"><button type="button" role="checkbox" aria-checked={on} onClick={() => setPicked(on ? picked.filter((x) => x !== n) : [...picked, n])} className="flex w-full items-center gap-3 py-2.5 text-left"><Checkbox on={on} label={on ? 'On' : 'Off'} /><span className="min-w-0 flex-1"><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{does}</span></span>{effect !== 'Reads' && <Badge tone={effect === 'Moves money' ? 'never' : 'neutral'}>{effect}</Badge>}</button></li>; })}</ul>
          <p className="mt-3 text-sm text-ink3">Kept as they are now. A later change waits for you.</p>
          <div className="mt-5 flex gap-2"><Button variant="primary" className="flex-1" disabled={!picked.length} onClick={() => { addOwn(kind, name, picked); onClose(); }}>{picked.length === 1 ? 'Add 1 tool' : `Add ${picked.length} tools`}</Button><Button onClick={() => setState('ask')}>Back</Button></div>
        </> : <>
          <div className="mt-4"><Segmented size="sm" label="What is it?" value={kind} onChange={swap} options={[{ value: 'mcp', label: 'MCP server' }, { value: 'api', label: 'API' }]} /></div>
          <label className="mt-4 block text-sm text-ink3">Name<input value={name} onChange={(e) => setName(e.target.value)} className={cx(input, 'text-base')} /></label>
          <label className="mt-4 block text-sm text-ink3">{kind === 'mcp' ? 'Address of the server' : 'Address of the API description (OpenAPI)'}<input value={address} onChange={(e) => setAddress(e.target.value)} className={cx(input, 'font-mono text-sm')} /></label>
          <label className="mt-4 block text-sm text-ink3">How it signs in<select className={cx(input, 'text-base')}><option>Its own sign-in page</option><option>A key</option><option>No sign-in, inside your network</option></select></label>
          <Button variant="primary" className="mt-6 w-full" disabled={state === 'looking' || !name.trim() || !address.trim()} onClick={look}>{state === 'looking' ? <><RefreshCw size={16} className="animate-spin motion-reduce:animate-none" />Looking for tools</> : 'Look for tools'}</Button>
        </>}
      </div>
    </Dialog>
  );
}

type Show = 'all' | ToolState;
const SHOW: { value: Show; label: string }[] = [{ value: 'all', label: 'All' }, { value: 'on', label: 'On' }, { value: 'ready', label: 'Switched off' }, { value: 'connect', label: 'To connect' }];
const find = (q: string) => { const w = q.trim().toLowerCase(); return (x: CatalogTool) => !w || `${x.name} ${x.does} ${x.job} ${sourceOf(x)}`.toLowerCase().includes(w); };

/** The whole list, as the first page of the Tool gateway. */
export function ToolCatalog({ connect, add }: { connect?: string; add?: OwnKind }) {
  const { tools, stateOf } = useCatalog();
  const [own, setOwn] = useState(add);
  const [q, setQ] = useState('');
  const [show, setShow] = useState<Show>('all');
  /** The tool whose system is being connected, on its own row. */
  const [asking, setAsking] = useState(() => tools.find((x) => x.app === connect)?.id);
  const rows = tools.filter(find(q)).filter((x) => show === 'all' || stateOf(x) === show);
  const n = (s: ToolState) => tools.filter((x) => stateOf(x) === s).length;
  const users = (id: string) => Object.keys(AGENT_TOOLS).filter((a) => AGENT_TOOLS[a].includes(id));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented size="sm" label="Show" value={show} onChange={setShow} options={SHOW.map((s) => ({ ...s, label: <>{s.label}<span className="num text-ink2">{s.value === 'all' ? tools.length : n(s.value)}</span></> }))} />
        <div className="flex flex-wrap items-center gap-2 @max-[720px]/app:w-full"><SearchField placeholder="Search tools" value={q} onChange={setQ} className="w-56 @max-[720px]/app:w-full" /><Button icon={Plus} variant="primary" onClick={() => setOwn('mcp')}>Add your own</Button></div>
      </div>
      <div className="mt-6 space-y-8">
        {JOBS.map((job) => {
          const mine = rows.filter((x) => x.job === job);
          return mine.length > 0 && (
            <section key={job} className="grid grid-cols-[168px_minmax(0,1fr)] gap-x-8 @max-[900px]/app:grid-cols-1">
              <h2 className="pt-3.5 font-semibold">{job}</h2>
              <ul className="grid grid-cols-2 gap-x-8 @max-[1180px]/app:grid-cols-1">
                {mine.map((x) => {
                  const s = stateOf(x), by = users(x.id);
                  return (
                    <li key={x.id} className="flex min-h-[61px] flex-wrap items-center gap-3 border-t border-line py-2.5">
                      <ToolMark tool={x} />
                      <span className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{x.name}</span><span className="block truncate text-sm text-ink3" title={x.does}>{sourceOf(x)}{x.mcp && ', MCP'}. {x.does}</span></span>
                      {s === 'on' && <span className="flex -space-x-1.5 @max-[720px]/app:hidden">{by.slice(0, 3).map((id) => <span key={id} title={agentById(id).name}><Seal name={agentById(id).name} hue={agentById(id).hue} size={20} /></span>)}</span>}
                      {s === 'on' ? <span className="flex w-10 items-center gap-1 text-sm text-ink2"><Check size={14} className="text-allow" />On</span>
                        : s === 'ready' ? <Button size="sm" aria-label={`Switch on: ${x.name}`} onClick={() => turnOn(x.id)}>Switch on</Button>
                        : <Button size="sm" aria-expanded={asking === x.id} aria-label={`Connect ${sourceOf(x)} for: ${x.name}`} onClick={() => setAsking(asking === x.id ? undefined : x.id)}>{asking === x.id ? 'Close' : 'Connect'}</Button>}
                      {asking === x.id && s === 'connect' && <div className="basis-full pb-1"><ConnectInline app={x.app!} onDone={() => setAsking(undefined)} /></div>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!rows.length && <p className="py-12 text-center text-ink3">{q ? `No tool matches “${q}”. You can add your own.` : 'Nothing left here.'}</p>}
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-canvas px-5 py-4">
        <p className="min-w-0 flex-1 basis-72"><b className="font-medium">Something else?</b> <span className="text-ink2">Add any MCP server or API.</span></p>
        <div className="flex flex-wrap gap-2"><Button size="sm" icon={Plus} onClick={() => setOwn('mcp')}>MCP server</Button><Button size="sm" icon={Plus} onClick={() => setOwn('api')}>API</Button></div>
      </div>
      <p className="mt-4 text-sm text-ink3">Switching a tool on gives it to nobody yet.</p>
      {own && <AddOwn start={own} onClose={() => setOwn(undefined)} />}
    </>
  );
}

/** The same list as a dialog, wherever a tool is chosen. One click picks it, and switches it on when needed. With `later`, a system that is not connected is picked anyway and connected on its own row. */
export function ToolPicker({ title, has = [], onPick, onClose, later }: { title: string; has?: string[]; onPick: (t: CatalogTool) => void; onClose: () => void; later?: boolean }) {
  const { tools, stateOf } = useCatalog();
  const [q, setQ] = useState('');
  const [own, setOwn] = useState<OwnKind>();
  const [connect, setConnect] = useState<CatalogTool>();
  const rows = tools.filter(find(q));
  const pick = (x: CatalogTool) => {
    if (stateOf(x) === 'connect' && !later) { setConnect(x); return; }
    if (stateOf(x) === 'ready') turnOn(x.id);
    onPick(x); onClose();
  };
  if (connect) return <ConnectDialog app={connect.app!} onClose={() => setConnect(undefined)} onDone={() => { onPick(connect); onClose(); }} />;
  if (own) return <AddOwn start={own} onClose={() => setOwn(undefined)} />;
  return (
    <Dialog label={title} onClose={onClose} wide>
      <div className="flex items-center gap-3 px-6 pt-5"><h2 className="flex-1 text-xl font-semibold">{title}</h2><Close onClose={onClose} /></div>
      <div className="border-b border-line px-6 pt-3 pb-4"><div className="flex gap-2"><SearchField first placeholder="Search, for example sanctions, email or web" value={q} onChange={setQ} className="min-w-0 flex-1" /><Button icon={Plus} onClick={() => setOwn('mcp')}>Add your own</Button></div></div>
      <div className="scroll min-h-0 flex-1 px-4 pt-1 pb-4">
        {JOBS.map((job) => {
          const mine = rows.filter((x) => x.job === job);
          return mine.length > 0 && (
            <section key={job}>
              <h3 className="px-2 pt-4 pb-1 text-sm text-ink3">{job}</h3>
              <ul>{mine.map((x) => {
                const s = stateOf(x), own = has.includes(x.id);
                return <li key={x.id}><button type="button" disabled={own} onClick={() => pick(x)} className={cx('flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left', !own && 'hover:bg-sunken')}>
                  <ToolMark tool={x} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.name}</span><span className="block truncate text-sm text-ink3">{sourceOf(x)}{x.mcp && ', MCP'}. {x.does}</span></span>
                  {x.effect !== 'Reads' && <Badge tone={x.effect === 'Moves money' ? 'never' : 'neutral'} className="@max-[720px]/app:hidden">{x.effect}</Badge>}
                  <span className={cx('w-24 text-right text-sm', own ? 'text-ink3' : 'font-medium text-brandink')}>{own ? 'Already has it' : s === 'on' || (later && s === 'connect') ? 'Add' : s === 'ready' ? 'Switch on' : 'Connect'}</span>
                </button></li>;
              })}</ul>
            </section>
          );
        })}
        {!rows.length && <p className="py-16 text-center text-ink3">No tool matches “{q}”.</p>}
      </div>
    </Dialog>
  );
}
