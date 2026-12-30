import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CircleQuestionMark, Activity, BookOpen, Bot, Cpu, FileChartColumn, FileClock, Frame, GraduationCap, House, Inbox, ListChecks,
  Moon, OctagonPause, Plug, Scale, Search, Settings, ShieldCheck, MessageSquare, Sun, Waypoints, Workflow, Wrench, type LucideIcon,
} from 'lucide-react';
import { AGENTS, BANK, ME } from '../data';
import { useDecisions } from '../decisions';
import { OverlayContext } from './Catalog';
import { cx, Person } from './kit';
import { Seal } from './Seal';
import { useScreenState } from './states';
import { useNeeds, type Gateway } from './needs';

/** True when a screen is drawn inside a board frame rather than as the prototype. */
export const BoardContext = createContext(false);

interface Item { name: string; to: string; icon: LucideIcon; count?: boolean; /** A gateway shows a dot while something in it waits. */ gate?: Gateway; /** Other addresses that belong to this item. */ also?: string[] }
const WORK: Item[] = [
  { name: 'Home', to: '/home', icon: House },
  { name: 'Inbox', to: '/inbox', icon: Inbox, count: true },
  { name: 'Tasks', to: '/tasks', icon: ListChecks },
];
const CREW: Item[] = [
  { name: 'Agents', to: '/agents', icon: Bot },
  { name: 'SmartFlows', to: '/smartflows', icon: Workflow },
  { name: 'Skills', to: '/skills', icon: GraduationCap },
  { name: 'Knowledge', to: '/knowledge', icon: BookOpen },
  { name: 'Artifacts', to: '/artifacts', icon: FileChartColumn },
];
// Every call to a model, a system or another agent goes through one of these. Connections live in the Tool gateway.
const GATEWAYS: Item[] = [
  { name: 'LLM gateway', to: '/llm-gateway', icon: Cpu, gate: 'llm' },
  { name: 'Tool gateway', to: '/tool-gateway', icon: Plug, gate: 'tool', also: ['/connections'] },
  { name: 'Agent gateway', to: '/agent-gateway', icon: Waypoints, gate: 'agent' },
];
const CONTROL: Item[] = [
  { name: 'Governance', to: '/governance', icon: Scale },
  { name: 'Monitoring', to: '/monitoring', icon: Activity },
  { name: 'Audit trail', to: '/audit', icon: FileClock },
];

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('auracrew_mock_theme', next ? 'dark' : 'light');
    setDark(next);
  };
  return { dark, toggle };
}

const HIDE = '@max-[1000px]/app:hidden';
const row = 'flex h-8 w-full items-center gap-3 rounded-lg px-3 text-base transition-colors @max-[1000px]/app:justify-center @max-[1000px]/app:px-0';
const quiet = 'text-ink2 hover:bg-ink/5 hover:text-ink';
const groupName = `mb-1 px-3 text-xs text-ink3 ${HIDE}`;

/** An empty screen shows an empty bank, so nothing is waiting there either. */
function useWaiting() {
  const { open } = useDecisions();
  return useScreenState().state === 'empty' ? 0 : open.length;
}

function Group({ name, items }: { name?: string; items: Item[] }) {
  const waiting = useWaiting();
  const { pathname } = useLocation();
  const needs = useNeeds(), empty = useScreenState().state === 'empty';
  return (
    <div className="mt-4 first:mt-0">
      {name && <div className={groupName}>{name}</div>}
      {items.map(({ name: n, to, icon: Icon, count, gate, also }) => (
        <NavLink key={to} to={to} title={n} className={({ isActive }) => cx(row, isActive || also?.some((p) => pathname.startsWith(p)) ? 'bg-brandwash font-semibold text-brandink' : quiet)}>
          <Icon size={16} className="shrink-0" />
          <span className={HIDE}>{n}</span>
          {count && waiting > 0 && <span className={cx('num ml-auto rounded-md bg-brand px-1.5 text-xs leading-[18px] font-semibold text-white', HIDE)}>{waiting}</span>}
          {gate && !empty && needs.count(gate) > 0 && <span title={`${needs.count(gate)} need attention`} className={cx('num ml-auto rounded-md bg-askwash px-1.5 text-xs leading-[18px] font-semibold text-ask', HIDE)}>{needs.count(gate)}</span>}
        </NavLink>
      ))}
    </div>
  );
}

function Sidebar({ onSearch }: { onSearch: () => void }) {
  const { dark, toggle } = useTheme();
  const board = useContext(BoardContext);
  const { state } = useScreenState();
  const { pathname } = useLocation();
  const dayOne = state === 'empty' && pathname !== '/inbox';
  return (
    <nav aria-label="Main" className="flex h-full w-[224px] shrink-0 flex-col border-r border-line bg-side px-3 pt-4 pb-3 @max-[1000px]/app:w-[60px] @max-[720px]/app:hidden">
      <Link to="/home" className="mb-4 flex items-center px-3 @max-[1000px]/app:px-0" aria-label="AuraCrew home">
        {[['purple', 'dark:hidden'], ['white', 'hidden dark:block']].map(([c, show]) => <img key={c} src={`${import.meta.env.BASE_URL}logo-${c}.svg`} alt="AuraCrew" className={cx('h-8 @max-[1000px]/app:h-auto @max-[1000px]/app:w-9', show)} />)}
      </Link>
      <button type="button" onClick={onSearch} aria-label="Search or run a command" className={cx(row, 'mb-3 shrink-0 border border-line2 bg-surface text-ink3 hover:border-ink3')}>
        <Search size={16} className="shrink-0" /><span className={HIDE}>Search</span>
        <kbd className={cx('ml-auto font-sans text-xs text-ink3', HIDE)}>Ctrl K</kbd>
      </button>
      <div className="scroll min-h-0 flex-1 [scrollbar-width:none]">
        <Group items={WORK} />
        <Group name="Crew" items={CREW} />
        <Group name="Gateways" items={GATEWAYS} />
        <Group name="Control" items={CONTROL} />
        {!dayOne && <div className="mt-4">
          <div className={groupName}>Pinned agents</div>
          {AGENTS.filter((a) => a.pinned).map((a) => (
            <Link key={a.id} to={`/agents/${a.id}/overview`} title={a.name} className={cx(row, quiet)}>
              <span className="-mx-0.5 flex shrink-0"><Seal name={a.name} hue={a.hue} size={20} working={a.status === 'working'} /></span>
              <span className={cx('truncate', HIDE)}>{a.name}</span>
            </Link>
          ))}
        </div>}
      </div>
      <div className="mt-2 border-t border-line pt-2">
        {!board && <a href={import.meta.env.BASE_URL} title="All mockups" className={cx(row, quiet)}><Frame size={16} /><span className={HIDE}>All mockups</span></a>}
        <NavLink to="/settings/access" title="Settings" className={cx(row, quiet)}><Settings size={16} /><span className={HIDE}>Settings</span></NavLink>
        <div className="mt-1 flex items-center gap-3 px-2 py-1.5 @max-[1000px]/app:justify-center @max-[1000px]/app:px-0">
          <Person name={ME} size={28} />
          <span className={cx('min-w-0 leading-tight', HIDE)}>
            <span className="block truncate text-sm font-medium">{ME}</span>
            <span className="block truncate text-xs text-ink3">{BANK}</span>
          </span>
          <button type="button" onClick={toggle} aria-label={dark ? 'Use light theme' : 'Use dark theme'} className={cx('ml-auto grid size-7 place-items-center rounded-lg text-ink3 hover:bg-ink/5 hover:text-ink', HIDE)}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </nav>
  );
}

function PhoneNav() {
  const waiting = useWaiting();
  const items: Item[] = [...WORK, CREW[0], { ...CONTROL[1], name: 'Monitor' }];
  return (
    <nav aria-label="Main" className="hidden shrink-0 border-t border-line bg-surface px-2 pt-1.5 pb-4 @max-[720px]/app:flex">
      {items.map(({ name, to, icon: Icon, count }) => (
        <NavLink key={to} to={to} className={({ isActive }) => cx('relative flex h-11 flex-1 flex-col items-center justify-center gap-0.5 text-2xs font-medium', isActive ? 'text-brandink' : 'text-ink3')}>
          <Icon size={20} />{name}
          {count && waiting > 0 && <span className="num absolute top-0 left-1/2 ml-1.5 rounded-full bg-brand px-1.5 text-2xs leading-4 font-semibold text-white">{waiting}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

const COMMANDS = [
  { group: 'Do', items: [
    { label: 'Ask Aura to…', hint: 'Give the crew a task', to: '/home', icon: MessageSquare },
    { label: 'Create an agent', hint: 'Start from a goal', to: '/agents/new/build', icon: Bot },
    { label: 'Create a SmartFlow', hint: 'The same steps every time', to: '/smartflows/new/build', icon: Workflow },
    { label: 'Agent or SmartFlow?', hint: 'What each one is for', to: '/new', icon: CircleQuestionMark },
    { label: 'Make a guardrail', hint: 'Answer three questions', to: '/governance/guardrails/new', icon: ShieldCheck },
    { label: 'Connect a system', hint: 'Salesforce, Slack, your own API or MCP server', to: '/tool-gateway/connections', icon: Plug },
    { label: 'All tools', hint: 'Web search, KYC, credit, messages and more', to: '/tool-gateway/catalog', icon: Wrench },
    { label: 'All models', hint: 'What is approved, and what you can add', to: '/llm-gateway/models', icon: Cpu },
    { label: 'Agent teams', hint: 'Who may call whom', to: '/agent-gateway/teams', icon: Bot },
    { label: 'Connect knowledge', hint: 'SharePoint, files, databases', to: '/knowledge/new', icon: BookOpen },
    { label: 'Stop agents', hint: 'One, a team or all of them', to: '/governance/overview?stop', icon: OctagonPause },
  ] },
  { group: 'Open', items: [
    { label: 'Fjordline Seafood AS, €480,000 working capital', hint: 'Task, waiting on you', to: '/tasks/fjordline', icon: ListChecks },
    { label: 'SME credit decision', hint: 'SmartFlow, 8 steps', to: '/smartflows/sme-credit', icon: Workflow },
    { label: 'Core Banking', hint: 'Connection, 23 tools', to: '/connections/core', icon: Plug },
  ] },
];

function CommandMenu({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const board = useContext(BoardContext);
  const navigate = useNavigate();
  const groups = COMMANDS.map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase())) })).filter((g) => g.items.length);
  const go = (to: string) => { navigate(to); onClose(); };
  return (
    <div className="absolute inset-0 z-50 flex justify-center bg-black/40 px-4 pt-32" onClick={onClose}>
      <div role="dialog" aria-label="Command menu" className="h-fit w-full max-w-[600px] overflow-hidden rounded-2xl border border-line bg-surface shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex h-14 items-center gap-3 border-b border-line px-5">
          <Search size={16} className="text-ink3" />
          <input autoFocus={!board} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(groups[0]?.items[0].to ?? '/home'); }}
            placeholder="Search agents, tasks and customers, or type a command" aria-label="Command" className="w-full bg-transparent text-lg outline-none placeholder:text-ink3" />
        </div>
        <div className="p-2">
          {groups.map((g, gi) => (
            <div key={g.group} className="pb-1">
              <div className="px-3 pt-2 pb-1 text-sm text-ink3">{g.group}</div>
              {g.items.map(({ label, hint, to, icon: Icon }, i) => (
                <button key={label} type="button" onClick={() => go(to)} className={cx('flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-select', gi === 0 && i === 0 && 'bg-canvas')}>
                  <Icon size={16} className="shrink-0 text-ink3" /><span className="truncate font-medium">{label}</span><span className="ml-auto shrink-0 text-sm text-ink3">{hint}</span>
                </button>
              ))}
            </div>
          ))}
          {!groups.length && <p className="px-3 py-8 text-center text-ink3">Nothing matches “{q}”. Press Enter to ask Aura instead.</p>}
        </div>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { search } = useLocation();
  const board = useContext(BoardContext);
  const [menu, setMenu] = useState(() => search.includes('menu=1'));
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (board) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setMenu((m) => !m); }
      if (e.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board]);
  return (
    <div className="@container/app relative flex h-full w-full overflow-hidden bg-surface text-ink">
      <Sidebar onSearch={() => setMenu(true)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-h-0 flex-1"><OverlayContext value={overlay}>{children}</OverlayContext></main>
        <PhoneNav />
      </div>
      <div ref={setOverlay} />
      {menu && <CommandMenu onClose={() => setMenu(false)} />}
    </div>
  );
}
