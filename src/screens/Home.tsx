import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Check, CircleCheck, Paperclip, TrendingDown, TriangleAlert } from 'lucide-react';
import { AGENTS, agentById } from '../data';
import { decide, useDecisions } from '../decisions';
import { Badge, Button, cx, LinkButton, MandateStrip, MoreLink, Person, Section } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Problem, Retry, useScreenState } from '../ui/states';
import { HomeEmpty } from './Empty';
import { CrewLoading, HomeTopLoading } from './Loading';

/** Each suggestion and the plan Aura shows for it. */
const PLANS: Record<string, [agent: string, does: string][]> = {
  'Refresh the 12 KYC files that expire this month': [['registry-lookup', 'collects current owners and filings'], ['screening', 'checks everyone it finds'], ['kyc-refresh', 'updates the files and asks you before closing any']],
  'Why did payment rejects double on Tuesday?': [['payment-repair', 'groups Tuesday’s rejects by bank, format and reason'], ['document-reader', 'reads the scheme notices from that week'], ['reg-reporting', 'writes a one-page answer with its sources']],
  'Draft the board pack on open AML cases': [['aml-triage', 'counts open cases by age, risk and outcome'], ['reg-reporting', 'explains what changed since the last pack'], ['document-reader', 'lays it out in the board template for you to edit']],
};
const IDEAS = Object.keys(PLANS);
const NOW: Record<string, [string, string]> = {
  'aml-triage': ['Reading 214 transfers across four linked accounts', '6 of 8'],
  'payment-repair': ['Fixing payment 42 of 63 in the morning queue', '41 of 63'],
  'document-reader': ['Extracting tables from the Fjordline accounts', '3 of 4'],
  screening: ['Checking 11 directors against updated lists', '7 of 11'],
};
const NEWS = [
  { icon: TrendingDown, tone: 'text-allow', title: 'Alert backlog is down to 38', body: 'AML Triage closed 171 alerts yesterday. Nine went to an investigator.', to: '/agents/aml-triage/performance' },
  { icon: TriangleAlert, tone: 'text-never', title: 'Early Collections is paused', body: 'It failed the vulnerable customer check on 6 of 31 calls. Sofia Brandt is reviewing them.', to: '/monitoring/run' },
  { icon: Check, tone: 'text-allow', title: 'November liquidity return is ready', body: 'All 14 variances are explained. Anders Rehn files it on Friday.', to: '/artifacts' },
];

const COUNT = ['Nothing needs', 'One thing needs', 'Two things need', 'Three things need', 'Four things need', 'Five things need'];

export function Home() {
  const { open, done } = useDecisions();
  const [text, setText] = useState('');
  const [plan, setPlan] = useState<string | null>(null);
  const { state, retry } = useScreenState();
  const rest = open.filter((i) => i.id !== 'offer');
  if (state === 'empty') return <HomeEmpty />;
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1120px] px-8 pt-10 pb-14 @max-[720px]/app:px-4 @max-[720px]/app:pt-6">
        {state === 'loading' ? <HomeTopLoading /> : <>
        <h1 className="text-title font-semibold text-balance @max-[720px]/app:text-3xl @max-[720px]/app:leading-tight">{COUNT[open.length]} you{!done.offer && ', one before 16:00'}</h1>

        <div className="mt-5 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 @max-[900px]/app:grid-cols-1 @max-[900px]/app:gap-8">
          <Decision decision={done.offer} />
          <Section title={done.offer ? 'Waiting for you' : 'Also waiting'} action={<MoreLink to="/inbox">Open inbox</MoreLink>}>
            <ul className="border-t border-line">
              {rest.map((i) => {
                const a = agentById(i.agent);
                return (
                  <li key={i.id} className="border-b border-line">
                    <Link to={`/inbox?item=${i.id}`} className="group flex items-center gap-3 py-[11px]">
                      <Seal name={a.name} hue={a.hue} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium group-hover:text-brandink">{i.title}</span>
                        <span className={cx('num block truncate text-sm', i.tone === 'ask' ? 'text-ask' : 'text-ink3')}>{i.due}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
              {!rest.length && <li className="py-6 text-ink3">The crew has what it needs. New requests appear here.</li>}
            </ul>
          </Section>
        </div>
        </>}

        <form className="mt-8 flex items-end gap-1 rounded-2xl border border-line2 bg-card py-2 pr-2 pl-4 focus-within:border-brand"
          onSubmit={(e) => { e.preventDefault(); if (text.trim()) setPlan(text.trim()); }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} aria-label="Ask Aura" placeholder="Give the crew something new to do"
            className="block min-w-0 flex-1 resize-none self-center bg-transparent text-lg leading-6 outline-none placeholder:text-ink3" />
          <Button type="button" variant="ghost" icon={Paperclip} className="@max-[720px]/app:hidden">Attach</Button>
          <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-white hover:bg-brandhover disabled:bg-line disabled:text-ink3"><ArrowUp size={20} /></button>
        </form>
        {plan ? (
          <div className="mt-3 rounded-xl bg-brandwash p-4">
            <p className="font-medium">{PLANS[plan] ? 'Here is how the crew would do it' : 'Mockup: only the three suggestions have a plan. This is an example.'}</p>
            <ol className="mt-2 space-y-2">
              {(PLANS[plan] ?? PLANS[IDEAS[0]]).map(([id, what]) => (
                <li key={id} className="flex items-center gap-3"><Seal name={agentById(id).name} hue={agentById(id).hue} size={20} /><span><b className="font-medium">{agentById(id).name}</b> {what}</span></li>
              ))}
            </ol>
            <div className="mt-3 flex gap-2"><LinkButton to="/tasks" variant="primary">Start the task</LinkButton><Button onClick={() => setPlan(null)}>Change the request</Button></div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2 @max-[720px]/app:hidden">
            {IDEAS.map((i) => <button key={i} type="button" onClick={() => setText(i)} className="rounded-lg border border-line px-3 py-1.5 text-left text-sm text-ink2 hover:border-line2 hover:text-ink">{i}</button>)}
          </div>
        )}

        <section className="mt-10 rounded-2xl border border-line bg-card" aria-label="What the crew may do today">
          {state === 'loading' ? <CrewLoading /> : state === 'error' ? (
            <div className="px-6 py-6"><Problem title="We cannot show what the crew is doing" still={['Agents keep working, and still stop at their limits', 'Your inbox above is up to date']} actions={<><Retry onClick={retry} /><LinkButton to="/tasks">Open tasks instead</LinkButton></>}><p>The page asked for their status at 09:40 and got no answer. That is a problem with this page, not with the agents.</p></Problem></div>
          ) : <>
          <div className="px-5 pt-4 pb-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="text-lg font-semibold">What {AGENTS.length} agents may do today, counted in tools</h2>
              <Badge tone="allow" icon={Check}>All guardrails on</Badge>
            </div>
            <MandateStrip height={18} legend mandate={{ alone: 89, ask: 33, never: 22 }} />
          </div>
          <ul className="grid grid-cols-2 border-t border-line @max-[900px]/app:grid-cols-1">
            {Object.entries(NOW).map(([id, [doing, steps]], i) => {
              const a = agentById(id);
              return (
                <li key={id} className={cx('min-w-0 border-line', i > 1 && 'border-t', i === 1 && '@max-[900px]/app:border-t', i % 2 === 0 && 'border-r @max-[900px]/app:border-r-0')}>
                  <Link to={`/agents/${id}/overview`} className="group flex items-center gap-4 px-5 py-4">
                    <Seal name={a.name} hue={a.hue} size={36} working />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3"><span className="font-medium group-hover:text-brandink">{a.name}</span><span className="num text-sm text-ink3">Step {steps}</span></span>
                      <span className="block truncate text-sm text-ink3">{doing}</span>
                      <span className="mt-2 block"><MandateStrip mandate={a.mandate} height={5} /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          </>}
        </section>

        {state !== 'loading' && <Section title="Since yesterday" className="mt-10">
          <div className="grid grid-cols-3 gap-x-8 gap-y-5 @max-[900px]/app:grid-cols-1">
            {NEWS.map(({ icon: Icon, tone, title, body, to }) => (
              <Link key={title} to={to} className="group flex gap-3 border-t border-line pt-3">
                <Icon size={16} className={cx('mt-0.5 shrink-0', tone)} />
                <span><span className="block font-medium group-hover:text-brandink">{title}</span><span className="mt-0.5 block text-sm text-ink3">{body}</span></span>
              </Link>
            ))}
          </div>
        </Section>}
      </div>
    </div>
  );
}

/** The one decision with a deadline today, drawn as the mandate it goes past. */
function Decision({ decision }: { decision?: 'approved' | 'declined' }) {
  const a = agentById('credit-memo');
  if (decision) {
    return (
      <div className="flex flex-col items-start justify-center rounded-2xl border border-line bg-card p-6">
        <CircleCheck size={26} className={decision === 'approved' ? 'text-allow' : 'text-ink3'} />
        <p className="mt-3 text-2xl leading-7 font-medium">You {decision} €480,000 for Fjordline Seafood</p>
        <p className="mt-1 text-ink2">{decision === 'approved' ? 'Credit Memo is sending the offer.' : 'Credit Memo has stopped and noted why.'}</p>
        <div className="mt-4 flex gap-2"><LinkButton to="/tasks/fjordline">Open the task</LinkButton><Button variant="ghost" onClick={() => decide('offer')}>Undo</Button></div>
      </div>
    );
  }
  return (
    <article className="rounded-2xl border border-line2 bg-card p-6 @max-[720px]/app:p-4">
      <div className="flex items-center gap-3"><Seal name={a.name} hue={a.hue} size={26} /><span className="text-ink2"><b className="font-medium text-ink">{a.name}</b> wants to offer</span><span className="num ml-auto text-sm font-medium text-ask">Due 16:00</span></div>
      <p className="num mt-3 text-6xl leading-[1.1] font-medium @max-[720px]/app:text-5xl">€480,000</p>
      <p className="text-ink2">to Fjordline Seafood AS, as working capital for 24 months</p>
      <div className="mt-5 flex gap-0.5" role="img" aria-label="Credit Memo may offer 250,000 euro alone. The other 230,000 euro needs you.">
        <span className="auth-alone h-[18px] w-[52.1%] rounded-[2px]" /><span className="auth-ask h-[18px] flex-1 rounded-[2px]" />
      </div>
      <div className="num mt-1.5 flex text-sm text-ink2"><span className="w-[52.1%]">€250,000 it may offer alone</span><span className="font-medium text-ask">€230,000 needs you</span></div>
      <p className="mt-4 max-w-[58ch] text-ink2">Cash flow covers the debt 1.62 times; policy asks for 1.25. One customer buys 38% of its volume, so the memo adds a yearly review.</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3"><LinkButton to="/inbox?item=offer" variant="primary">Review and sign</LinkButton><span className="flex items-center gap-2 text-sm text-ink3"><Person name="Jonas Feld" size={22} />Jonas Feld signed at 09:34</span></div>
    </article>
  );
}
