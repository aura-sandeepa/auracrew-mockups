import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { allTools, NEEDS, useCatalog } from '../catalog';
import { ConnectDialog } from '../ui/Catalog';
import { ArrowLeft, Check, CircleAlert, EyeOff, Hand, RefreshCw, TriangleAlert } from 'lucide-react';
import { APPS, agentById } from '../data';
import { AppTile, Badge, Button, cx, LinkButton, MoreLink, Page, SearchField, Section, Tabs } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { useScreenState, withoutCounts } from '../ui/states';
import { ConnectionsEmpty } from './Empty';
import { ConnectionsLoading } from './Loading';

type Row = { id: string; reads: number; writes: number; used: string[]; health: 'ok' | 'slow' | 'expired' | 'none'; calls: string };
const ROWS: Row[] = [
  { id: 'core', reads: 15, writes: 8, used: ['credit-memo', 'aml-triage', 'payment-repair', 'collections'], health: 'ok', calls: '48,210' },
  { id: 'salesforce', reads: 12, writes: 9, used: ['credit-memo', 'kyc-refresh', 'complaints'], health: 'ok', calls: '12,904' },
  { id: 'comply', reads: 6, writes: 1, used: ['screening'], health: 'ok', calls: '18,066' },
  { id: 'companies', reads: 9, writes: 0, used: ['registry-lookup'], health: 'ok', calls: '15,360' },
  { id: 'bureau', reads: 4, writes: 0, used: ['credit-memo'], health: 'slow', calls: '1,236' },
  { id: 'scrive', reads: 3, writes: 4, used: ['credit-memo'], health: 'ok', calls: '604' },
  { id: 'banking', reads: 5, writes: 0, used: ['kyc-refresh', 'collections'], health: 'expired', calls: '2,118' },
  { id: 'warehouse', reads: 7, writes: 0, used: ['reg-reporting', 'aml-triage'], health: 'ok', calls: '9,440' },
  { id: 'docs', reads: 6, writes: 3, used: ['document-reader', 'credit-memo', 'kyc-refresh'], health: 'ok', calls: '31,077' },
  ...Object.keys(NEEDS).map((id): Row => ({ id, reads: allTools().filter((x) => x.app === id && x.effect === 'Reads').length, writes: allTools().filter((x) => x.app === id && x.effect !== 'Reads').length, used: [], health: 'none', calls: '0' })),
];

const TROUBLE: Record<string, { what: string; effect: string }> = {
  banking: { what: 'Its sign-in ran out at 07:30', effect: 'KYC Refresh and Early Collections cannot read bank statements.' },
  bureau: { what: 'Answers take 9 seconds, usually 1', effect: 'Credit Memo waits longer. Nothing has failed.' },
};
const COLS = 'grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_130px_110px_96px] items-center gap-4 px-4 @max-[900px]/app:grid-cols-[minmax(0,1fr)_auto]';
const WIDE = '@max-[900px]/app:hidden';

export function ConnectionsScreen() {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [fixed, setFixed] = useState(false);
  const { state } = useScreenState();
  const [sent, setSent] = useState(false);
  const refused = state === 'error';
  const { connected } = useCatalog();
  const [connect, setConnect] = useState<string>();
  const match = ROWS.filter((r) => APPS[r.id].name.toLowerCase().includes(q.toLowerCase())).map((r) => ((fixed && r.id === 'banking') || (r.health === 'none' && connected(r.id)) ? { ...r, health: 'ok' as const } : r));
  const trouble = tab === 'off' ? [] : match.filter((r) => r.health === 'expired' || r.health === 'slow').sort((x) => (x.health === 'expired' ? -1 : 1));
  const on = tab === 'off' ? [] : match.filter((r) => r.health === 'ok');
  const off = tab === 'on' ? [] : match.filter((r) => r.health === 'none');
  const joined = ROWS.filter((r) => r.health !== 'none' || connected(r.id)).length;
  if (state === 'empty') return <ConnectionsEmpty />;
  return (
    <Page title="Connections" sub="The systems you are signed in to. Each one brings tools, which you give to agents and SmartFlow steps."
      actions={<><SearchField placeholder="Search connections" value={q} onChange={setQ} className="w-60" /><LinkButton to="/tool-gateway/catalog">See every tool</LinkButton></>}
      tabs={<Tabs value={tab} onChange={setTab} items={withoutCounts([{ id: 'all', label: 'All', count: ROWS.length }, { id: 'on', label: 'Connected', count: joined }, { id: 'off', label: 'Available', count: ROWS.length - joined }], state === 'loading')} />}>
      {state === 'loading' ? <ConnectionsLoading /> : <div className="space-y-8">
        {trouble.length > 0 && (
          <Section title="Needs attention">
            <ul className="overflow-hidden rounded-xl border border-line2 bg-card">
              {trouble.map((r, i) => {
                const app = APPS[r.id], bad = r.health === 'expired';
                if (bad && refused) return (
                  <li key={r.id} role="alert" className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4">
                    <AppTile code={app.code} hue={app.hue} size={36} />
                    <div className="min-w-0 flex-1 basis-64">
                      <p><span className="font-semibold">{app.name}</span> <span className="ml-1.5 inline-flex items-center gap-1 font-medium text-never @max-[720px]/app:ml-0"><CircleAlert size={14} />Signing in again did not work</span></p>
                      <p className="mt-1 max-w-[64ch] text-ink2">Our certificate for {app.name} ran out at 07:30 today, so it refuses every sign-in. Someone in IT has to upload a new one.</p>
                      <p className="mt-2 max-w-[64ch] text-ink2"><b className="font-medium text-ink">What waits:</b> 14 tasks in KYC Refresh. They carry on by themselves once it works. Early Collections is already paused.</p>
                    </div>
                    {sent ? <p className="flex items-center gap-1.5 font-medium"><Check size={16} className="text-allow" />Sent to IT just now</p> : <div className="flex gap-2"><Button size="sm" variant="primary" onClick={() => setSent(true)}>Send to IT</Button><Button size="sm">Upload certificate</Button></div>}
                  </li>
                );
                return (
                  <li key={r.id} className={cx('flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4', i > 0 && 'border-t border-line')}>
                    <AppTile code={app.code} hue={app.hue} size={36} />
                    <div className="min-w-0 flex-1 basis-64"><p><Link to="/connections/core" className="font-semibold hover:text-brandink">{app.name}</Link> <span className={cx('ml-1.5 inline-flex items-center gap-1 font-medium @max-[720px]/app:ml-0', bad ? 'text-never' : 'text-ask')}>{bad ? <CircleAlert size={14} /> : <TriangleAlert size={14} />}{TROUBLE[r.id].what}</span></p><p className="text-ink2">{TROUBLE[r.id].effect}</p></div>
                    {bad ? <Button size="sm" variant="primary" icon={RefreshCw} onClick={() => setFixed(true)}>Sign in again</Button> : <Button size="sm">Tell me when it recovers</Button>}
                  </li>
                );
              })}
            </ul>
          </Section>
        )}
        {on.length > 0 && (
          <Section title="Working">
            <div className="rounded-xl border border-line bg-card">
              <div className={cx(COLS, 'h-9 text-sm font-medium text-ink3', WIDE)}><span>System</span><span>Tools</span><span>Used by</span><span className="text-right">Calls, 30 days</span><span className="text-right">State</span></div>
              {on.map((r, i) => {
                const app = APPS[r.id];
                return (
                  <Link key={r.id} to="/connections/core" className={cx(COLS, 'group py-2 hover:bg-sunken', i === 0 ? 'border-t border-line @max-[900px]/app:border-t-0' : 'border-t border-line', i === on.length - 1 && 'rounded-b-xl')}>
                    <span className="flex min-w-0 items-center gap-3"><AppTile code={app.code} hue={app.hue} size={30} /><span className="min-w-0"><span className="block truncate font-medium group-hover:text-brandink">{app.name}</span><span className="block truncate text-sm text-ink3">{app.kind}</span></span></span>
                    <span className={cx('num text-ink2', WIDE)}>{r.reads} read{r.writes > 0 && <span className="text-ink">, {r.writes} change data</span>}</span>
                    <span className={cx('flex -space-x-1.5', WIDE)}>{r.used.map((id) => <span key={id} title={agentById(id).name}><Seal name={agentById(id).name} hue={agentById(id).hue} size={22} /></span>)}</span>
                    <span className={cx('num text-right text-ink2', WIDE)}>{r.calls}</span>
                    <span className="flex items-center justify-end gap-1.5 text-sm text-ink2"><Check size={14} className="text-allow" />Healthy</span>
                  </Link>
                );
              })}
            </div>
          </Section>
        )}
        {off.length > 0 && (
          <Section title="Ready to connect">
            <ul className="grid grid-cols-3 gap-x-10 @max-[900px]/app:grid-cols-1">
              {off.map((r) => <li key={r.id} className="flex items-center gap-3 border-t border-line py-3"><AppTile code={APPS[r.id].code} hue={APPS[r.id].hue} size={30} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{APPS[r.id].name}</span><span className="block truncate text-sm text-ink3">{APPS[r.id].kind}</span></span><Button size="sm" onClick={() => setConnect(r.id)}>Connect</Button></li>)}
            </ul>
          </Section>
        )}
        {!match.length && <p className="py-16 text-center text-ink3">No connection by that name. You can add any API or MCP server.</p>}
      </div>}
      {connect && <ConnectDialog app={connect} onClose={() => setConnect(undefined)} />}
    </Page>
  );
}

type Rule = 'free' | 'ask' | 'off';
const TOOLS: { name: string; code: string; write?: boolean; money?: boolean; rule: Rule; upTo?: string; calls: string }[] = [
  { name: 'Read account turnover', code: 'accounts.turnover', rule: 'free', calls: '18,402' },
  { name: 'Read customer profile', code: 'customers.get', rule: 'free', calls: '14,118' },
  { name: 'List transactions', code: 'transactions.list', rule: 'free', calls: '11,930' },
  { name: 'Resubmit a payment', code: 'payments.resubmit', write: true, money: true, rule: 'ask', upTo: '€10,000', calls: '2,741' },
  { name: 'Create a facility offer', code: 'facilities.offer', write: true, rule: 'ask', upTo: '€250,000', calls: '188' },
  { name: 'Block an account', code: 'accounts.block', write: true, rule: 'ask', calls: '31' },
  { name: 'Pay out a loan', code: 'loans.disburse', write: true, money: true, rule: 'off', calls: '0' },
  { name: 'Change an interest margin', code: 'pricing.override', write: true, rule: 'off', calls: '0' },
];
const LOG: { who: string; what: string; at: string; res: 'Done' | 'Held' | 'Refused' }[] = [
  { who: 'credit-memo', what: 'facilities.offer', at: '09:36:12', res: 'Held' },
  { who: 'payment-repair', what: 'payments.resubmit', at: '09:35:58', res: 'Done' },
  { who: 'aml-triage', what: 'transactions.list', at: '09:35:41', res: 'Done' },
  { who: 'collections', what: 'accounts.block', at: '08:14:03', res: 'Refused' },
  { who: 'credit-memo', what: 'accounts.turnover', at: '09:15:20', res: 'Done' },
];

export function ConnectionScreen() {
  const a = APPS[useParams().id ?? 'core'] ?? APPS.core;
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-6 pb-14 @max-[720px]/app:px-4">
        <Link to="/connections" className="inline-flex items-center gap-1.5 text-sm text-ink3 hover:text-ink"><ArrowLeft size={14} />Connections</Link>
        <header className="mt-3 flex flex-wrap items-center gap-4">
          <AppTile code={a.code} hue={a.hue} size={56} />
          <div className="min-w-0 flex-1 basis-64"><h1 className="text-title font-semibold">{a.name}</h1><p className="text-ink3">{a.kind}, inside your network. Signs in as its own service account.</p></div>
          <Badge tone="allow" icon={Check}>Healthy</Badge><Button>Test</Button><Button variant="danger">Disconnect</Button>
        </header>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)_330px] gap-10 @max-[1180px]/app:grid-cols-1">
          <Section title="The most any agent may do" action={<MoreLink to="/tool-gateway/tools">Change in Tool gateway</MoreLink>}>
            <div className="rounded-xl border border-line bg-card">
              {TOOLS.map((t, i) => (
                <div key={t.code} className={cx('flex items-center gap-3 px-4 py-3 @max-[720px]/app:flex-wrap', i > 0 && 'border-t border-line')}>
                  <div className="min-w-0 flex-1 @max-[720px]/app:basis-full"><p className="flex items-center gap-2 font-medium">{t.name}{t.money ? <Badge tone="never">Moves money</Badge> : t.write && <Badge>Changes data</Badge>}</p><p className="font-mono text-xs text-ink3">{t.code}</p></div>
                  <span className="num w-20 text-right text-sm @max-[720px]/app:mr-auto @max-[720px]/app:text-left text-ink3">{t.calls} calls</span>
                  <span className="num flex w-[120px] items-center gap-1.5"><span className={cx(t.rule === 'free' ? 'auth-alone' : t.rule === 'off' ? 'auth-never' : 'auth-ask', 'size-2.5 rounded-[3px]')} />{t.rule === 'free' ? 'Alone' : t.rule === 'off' ? 'Never' : t.upTo ? `Up to ${t.upTo}` : 'Always asks'}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-ink3">8 of 23 tools shown, most used and most sensitive first.</p>
          </Section>
          <aside className="space-y-8">
            <Section title="Hidden from the model">
              <ul className="space-y-3">{[['Personal number', '19•••••• ••••'], ['Account number', 'NO93 •••• ••••'], ['Card number', '•••• 4417']].map(([k, v]) => <li key={k} className="flex items-center gap-3"><EyeOff size={16} className="text-ink3" />{k}<span className="num ml-auto text-ink3">{v}</span></li>)}</ul>
              <p className="mt-3 text-sm text-ink3">People and tools still see the real values.</p>
            </Section>
            <Section title="Latest calls">
              <ul>{LOG.map((l) => { const g = agentById(l.who); return <li key={l.at} className="flex items-center gap-3 border-b border-line py-3 last:border-0"><Seal name={g.name} hue={g.hue} size={24} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.name}</span><span className="block truncate font-mono text-xs text-ink3">{l.what}</span></span><span className="text-right">{l.res === 'Done' ? <span className="text-ink2">Done</span> : <Badge tone={l.res === 'Held' ? 'ask' : 'never'} icon={l.res === 'Held' ? Hand : undefined}>{l.res}</Badge>}<span className="num block text-xs text-ink3">{l.at}</span></span></li>; })}</ul>
            </Section>
          </aside>
        </div>
      </div>
    </div>
  );
}
