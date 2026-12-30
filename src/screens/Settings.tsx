import { useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { Check, ChevronRight, Minus, Users } from 'lucide-react';
import { AppTile, Button, cx, LegendKey, Person, Section } from '../ui/kit';

const NAV = [
  { name: 'Organisation', items: [['General', 'general'], ['People', 'people'], ['Teams', 'teams'], ['Roles and access', 'access'], ['Sign-in', 'sign-in']] },
  { name: 'Agents', items: [['Data and retention', 'data'], ['Browser and code', 'browser']] },
  { name: 'Delivery', items: [['Where it runs', 'providers'], ['Environments', 'environments'], ['Git', 'git']] },
] as const;

export function SettingsScreen() {
  const { tab = 'access' } = useParams();
  const title = NAV.flatMap((g) => g.items as readonly (readonly [string, string])[]).find(([, id]) => id === tab)?.[0] ?? 'Roles and access';
  return (
    <div className="flex h-full">
      <nav aria-label="Settings" className="scroll w-[212px] shrink-0 border-r border-line px-3 pt-8 @max-[720px]/app:hidden">
        <h1 className="mb-4 px-3 text-title font-semibold">Settings</h1>
        {NAV.map((g) => <div key={g.name} className="mb-4"><div className="mb-1 px-3 text-sm text-ink3">{g.name}</div>{g.items.map(([n, id]) => <NavLink key={id} to={`/settings/${id}`} className={({ isActive }) => cx('flex h-8 items-center rounded-lg px-3', isActive ? 'bg-select font-medium' : 'text-ink2 hover:bg-sunken')}>{n}</NavLink>)}</div>)}
      </nav>
      <div className="scroll min-w-0 flex-1"><div className="mx-auto max-w-[920px] px-8 pt-8 pb-14 @max-[720px]/app:px-4">
        <h2 className="text-title font-semibold">{title}</h2>
        {tab === 'access' ? <Access /> : tab === 'providers' ? <Providers /> : <p className="mt-3 text-ink3">Not drawn yet. See Roles and access.</p>}
      </div></div>
    </div>
  );
}

/* ── Where it runs: one provider per service, changed without touching an agent ── */

const CLOUDS = ['Amazon Web Services', 'Our own servers', 'Microsoft Azure', 'Google Cloud'];
const CLOUD_MARKS = [{ code: 'AW', hue: 55, logo: 'aws' }, { code: 'Ow', hue: 200 }, { code: 'Az', hue: 235, logo: 'azure' }, { code: 'GC', hue: 145, logo: 'gcp' }];
const SERVICES: [name: string, does: string, at: number][] = [['Knowledge search', 'Finds the right page', 0], ['Agent memory', 'What agents keep', 1], ['Guardrail checks', 'Private data, hidden orders', 0], ['Agent runtime', 'Where agents run', 1]];
const ELSEWHERE: [name: string, now: string, to: string][] = [['Models', '3 providers', '/llm-gateway/models'], ['Connections', '9 systems connected', '/tool-gateway/connections']];

function Providers() {
  const [at, setAt] = useState(SERVICES.map((s) => s[2]));
  const [sent, setSent] = useState(false);
  const changes = at.filter((x, i) => x !== SERVICES[i][2]).length;
  const row = 'grid grid-cols-[minmax(0,1fr)_260px] items-center gap-4 border-b border-line py-3 @max-[720px]/app:grid-cols-1 @max-[720px]/app:gap-2';
  return (
    <>
      <p className="mt-1 text-ink3">One provider per service. Agents do not change.</p>
      <ul className="mt-6 border-t border-line">
        {SERVICES.map(([n, does], i) => (
          <li key={n} className={row}><span><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{does}</span></span>
            <span className="flex items-center gap-2"><AppTile of={CLOUD_MARKS[at[i]]} size={36} />
            <select aria-label={n} value={at[i]} onChange={(e) => { setAt(at.map((x, j) => (j === i ? Number(e.target.value) : x))); setSent(false); }} className={cx('h-9 w-full rounded-lg border bg-surface px-3 outline-none focus:border-brand', at[i] !== SERVICES[i][2] ? 'border-brand font-semibold' : 'border-line2')}>{CLOUDS.map((c, k) => <option key={c} value={k}>{c}</option>)}</select></span></li>
        ))}
        {ELSEWHERE.map(([n, now, to]) => <li key={n} className={row}><span className="font-medium">{n}</span><Link to={to} className="flex h-9 items-center justify-between rounded-lg px-3 text-ink2 hover:bg-sunken hover:text-brandink">{now}<ChevronRight size={16} /></Link></li>)}
      </ul>
      <div className="mt-5 flex items-center gap-3">{sent ? <span role="status" className="flex items-center gap-1.5 font-medium"><Check size={16} className="text-allow" />Sent to Anders Rehn</span> : <Button variant="primary" disabled={!changes} onClick={() => setSent(true)}>{changes ? 'Test, then send for review' : 'Nothing changed yet'}</Button>}{changes > 0 && !sent && <Button onClick={() => setAt(SERVICES.map((s) => s[2]))}>Undo</Button>}</div>
    </>
  );
}

type Can = 2 | 1 | 0; // yes, with a second person, no
const ROLES = ['Super Admin', 'Builder', 'Credit officer', 'Compliance', 'Colleague'];
const START: [string, Can[]][] = [
  ['Give agents a task', [2, 2, 2, 2, 2]], ['Build and edit agents', [2, 2, 0, 0, 0]], ['Put an agent live', [1, 1, 0, 0, 0]], ['Change a mandate', [1, 1, 0, 1, 0]], ['Approve offers', [0, 0, 2, 0, 0]], ['Write guardrails', [1, 0, 0, 1, 0]], ['Stop every agent', [1, 0, 0, 1, 0]], ['Read the audit trail', [2, 0, 0, 2, 0]],
];

function Access() {
  const [grid, setGrid] = useState(START);
  const flip = (r: number, c: number) => setGrid(grid.map(([n, row], i) => [n, i === r ? row.map((v, j) => (j === c ? (((v + 2) % 3) as Can) : v)) : row]));
  return (
    <>
      <p className="mt-1 max-w-[62ch] text-ink3">Select a cell to change it. Roles come from Entra ID groups.</p>
      <div className="scroll mt-6 rounded-xl border border-line bg-card">
        <table className="w-full min-w-[720px] text-center">
          <thead><tr><th className="w-[26%] px-4 text-left text-sm font-medium text-ink3">May</th>{ROLES.map((r) => <th key={r} className="h-11 text-sm font-semibold">{r}</th>)}</tr></thead>
          <tbody>{grid.map(([n, row], r) => <tr key={n}><td className="border-t border-line px-4 py-2 text-left font-medium">{n}</td>{row.map((v, c) => <td key={c} className="border-t border-l border-line p-1"><button type="button" onClick={() => flip(r, c)} aria-label={`${ROLES[c]}, ${n}: ${v === 2 ? 'yes' : v === 1 ? 'with a second person' : 'no'}`} className="grid h-9 w-full place-items-center rounded-md hover:bg-select">{v === 2 ? <Check size={16} className="text-allow" /> : v === 1 ? <span className="flex items-center gap-1 text-sm font-medium text-ask"><Users size={16} />2 people</span> : <Minus size={16} className="text-line2" />}</button></td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-5 text-sm text-ink2"><span className="flex items-center gap-1.5"><Check size={16} className="text-allow" />Yes</span><span className="flex items-center gap-1.5"><Users size={16} className="text-ask" />Only with a second person</span><span className="flex items-center gap-1.5"><Minus size={16} />No</span></div>
      <Section title="Signing limits" className="mt-10">
        <ul className="border-t border-line">{[['Elin Strand', 'Credit officer', '€750,000', 100], ['Jonas Feld', 'Relationship manager', '€100,000', 13.3], ['Credit Memo', 'Agent', '€250,000', 33.3]].map(([n, r, l, w]) => <li key={n as string} className="grid grid-cols-[230px_1fr_90px] items-center gap-4 border-b border-line py-3"><span className="flex items-center gap-3"><Person name={n as string} size={30} /><span><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{r}</span></span></span><span className="auth-alone h-2 rounded-[3px]" style={{ width: `${w}%` }} /><span className="num text-right font-medium">{l}</span></li>)}</ul>
        <p className="mt-3 text-sm text-ink3"><LegendKey c="auth-alone">People and agents follow the same limits table.</LegendKey></p>
      </Section>
    </>
  );
}
