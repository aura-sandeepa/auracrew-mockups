import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid, List, Plus } from 'lucide-react';
import { AGENTS } from '../data';
import { AgentName, LinkButton, MandateStrip, Page, Person, Risk, SearchField, Segmented, Status, Table, Tabs } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Notice, Retry, useScreenState, withoutCounts } from '../ui/states';
import { AgentsEmpty } from './Empty';
import { AgentsLoading } from './Loading';

const FILTERS: Record<string, (s: string) => boolean> = { all: () => true, active: (s) => s === 'working' || s === 'waiting' || s === 'idle', paused: (s) => s === 'paused', draft: (s) => s === 'draft' };

export function AgentsScreen() {
  const [tab, setTab] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [q, setQ] = useState('');
  const found = AGENTS.filter((a) => (a.name + a.does + a.team).toLowerCase().includes(q.toLowerCase()));
  const rows = found.filter((a) => FILTERS[tab](a.status));
  const { state, retry } = useScreenState();
  const stale = state === 'error';
  const count = (k: string) => found.filter((a) => FILTERS[k](a.status)).length;
  if (state === 'empty') return <AgentsEmpty />;
  return (
    <Page title="Agents" sub="The bar on each card shows its mandate: what it does alone, what it asks about, and what it never does."
      actions={<><Link to="/new" className="mr-2 font-medium text-brandink hover:underline">Agent or SmartFlow?</Link><LinkButton to="/agents/new/describe" variant="primary" icon={Plus}>New agent</LinkButton></>}
      tabs={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Tabs value={tab} onChange={setTab} items={withoutCounts([{ id: 'all', label: 'All', count: count('all') }, { id: 'active', label: 'Active', count: count('active') }, { id: 'paused', label: 'Paused', count: count('paused') }, { id: 'draft', label: 'Drafts', count: count('draft') }], state === 'loading')} />
          <div className="flex items-center gap-2 pb-1.5">
            <SearchField placeholder="Search agents" value={q} onChange={setQ} className="w-56" />
            <Segmented size="sm" label="View" value={view} onChange={setView} options={[{ value: 'grid', label: <LayoutGrid size={16} />, title: 'Grid' }, { value: 'list', label: <List size={16} />, title: 'List' }]} />
          </div>
        </div>
      }>
      {stale && <Notice tone="stale" title="Status last updated at 09:31." action={<Retry size="sm" primary={false} onClick={retry} />}>We cannot reach the status service. Agents keep working and still stop at their limits.</Notice>}
      {state === 'loading' ? <AgentsLoading /> : <>
      {!rows.length && <p className="py-16 text-center text-ink3">No agent matches that. Try a team name, or create one.</p>}
      {rows.length > 0 && (view === 'grid' ? (
        <div className="grid grid-cols-3 gap-4 @max-[1100px]/app:grid-cols-2 @max-[720px]/app:grid-cols-1">
          {rows.map((a) => (
            <Link key={a.id} to={`/agents/${a.id}/overview`} className="flex flex-col rounded-xl border border-line bg-card p-4 transition-colors hover:border-line2">
              <div className="flex items-start gap-3">
                <Seal name={a.name} hue={a.hue} size={44} working={!stale && a.status === 'working'} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-semibold">{a.name}</h2>
                  <Status status={a.status} at={stale ? '09:31' : undefined} />
                </div>
                {a.risk === 'High' && <Risk level={a.risk} word />}
              </div>
              <p className="mt-3 mb-4 line-clamp-2 text-ink2">{a.does}</p>
              <div className="mt-auto"><MandateStrip mandate={a.mandate} /></div>
              <div className="mt-3 flex items-center gap-2 text-sm text-ink3"><Person name={a.owner} size={20} />{a.team}<span className="num ml-auto">{a.tasks ? `${a.tasks.toLocaleString('en')} tasks` : 'Not live yet'}</span></div>
            </Link>
          ))}
        </div>
      ) : (
        <Table head={['Agent', 'Mandate', 'Risk', 'Status', 'Tasks, 30 days', 'Updated']} cols={['30%', '19%', '11%', '14%', '12%', '14%']} right={[5]} wide={[2, 3, 5, 6]}>
          {rows.map((a) => (
            <tr key={a.id} className="hover:bg-sunken">
              <td><Link to={`/agents/${a.id}/overview`}><AgentName id={a.id} size={32} sub={a.team} /></Link></td>
              <td><MandateStrip mandate={a.mandate} /></td>
              <td><Risk level={a.risk} /></td>
              <td><Status status={a.status} at={stale ? '09:31' : undefined} /></td>
              <td className="num">{a.tasks.toLocaleString('en')}</td>
              <td className="num text-sm text-ink3">{a.updated}</td>
            </tr>
          ))}
        </Table>
      ))}
      </>}
    </Page>
  );
}
