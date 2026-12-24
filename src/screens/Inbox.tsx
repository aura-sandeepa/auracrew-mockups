import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, CircleAlert, CircleCheck, Clock, FileText, MonitorUp, X } from 'lucide-react';
import { INBOX, agentById } from '../data';
import { decide, useDecisions, type Decision } from '../decisions';
import { AgentName, Badge, Button, cx, LinkButton, Person, Section, Segmented } from '../ui/kit';
import { Seal } from '../ui/Seal';
import { Retry, useScreenState } from '../ui/states';
import { PortalPreview } from './Artifacts';
import { InboxEmpty } from './Empty';
import { InboxItemLoading, InboxListLoading } from './Loading';

type Filter = 'all' | 'approve' | 'other';

export function InboxScreen() {
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const { done, open } = useDecisions();
  const { state, clear } = useScreenState();
  // The error drawn here is the one that matters most: a signature that could not be saved.
  const unsaved = state === 'error' && !done.offer;
  const count = (n: number) => (state === 'loading' ? '' : ` ${state === 'empty' ? 0 : n}`);
  const toApprove = open.filter((i) => i.kind === 'Approval').length;
  const picked = params.get('item');
  const item = INBOX.find((i) => i.id === picked) ?? INBOX[0];
  const list = INBOX.filter((i) => filter === 'all' || (filter === 'approve') === (i.kind === 'Approval'));

  return (
    <div className="flex h-full">
      <section className={cx('flex w-[348px] shrink-0 flex-col border-r border-line @max-[720px]/app:w-full @max-[720px]/app:border-0', picked && '@max-[720px]/app:hidden')}>
        <header className="px-5 pt-6 pb-3">
          <h1 className="text-title font-semibold">Inbox</h1>
          <div className="mt-3">
            <Segmented size="sm" label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: `All${count(open.length)}` }, { value: 'approve', label: `To approve${count(toApprove)}` }, { value: 'other', label: `Other${count(open.length - toApprove)}` }]} />
          </div>
        </header>
        {state === 'loading' ? <InboxListLoading /> : state === 'empty' ? <p className="px-5 pt-3 text-ink3 @max-[720px]/app:hidden">No open requests.</p> : <ul className="scroll min-h-0 flex-1 px-2 pb-4">
          {list.map((i) => {
            const a = agentById(i.agent), on = i.id === item.id;
            return (
              <li key={i.id}>
                <button type="button" onClick={() => setParams({ item: i.id })} aria-current={on} className={cx('flex w-full gap-3 rounded-xl px-3 py-3 text-left', on ? 'bg-select @max-[720px]/app:bg-transparent' : 'hover:bg-sunken')}>
                  <Seal name={a.name} hue={a.hue} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2"><span className="truncate text-sm text-ink3">{a.name}</span><span className="num ml-auto shrink-0 text-xs text-ink3">{i.when}</span></span>
                    <span className={cx('block font-medium text-pretty', done[i.id] && 'text-ink3 line-through')}>{i.title}</span>
                    <span className="block truncate text-sm text-ink3">{i.who}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-2">
                      {unsaved && i.id === 'offer' ? <Badge tone="never" icon={CircleAlert}>Not signed</Badge> : done[i.id] ? <Badge tone={done[i.id] === 'approved' ? 'allow' : 'neutral'}>{done[i.id] === 'approved' ? 'Approved' : 'Declined'}</Badge> : <Badge tone={i.tone}>{i.kind}</Badge>}
                      {!done[i.id] && <span className={cx('text-sm', i.tone === 'ask' ? 'text-ask' : 'text-ink3')}>{i.due}</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>}
        {state === 'empty' && <div className="scroll hidden min-h-0 flex-1 @max-[720px]/app:block"><InboxEmpty /></div>}
      </section>

      <section className={cx('flex min-w-0 flex-1 flex-col', !picked && '@max-[720px]/app:hidden')}>
        {state === 'empty' ? <div className="scroll min-h-0 flex-1"><InboxEmpty /></div> : state === 'loading' ? <div className="mx-auto w-full max-w-[760px] px-8 pt-6"><InboxItemLoading /></div> : <>
        <div className="scroll min-h-0 flex-1">
          <div className="mx-auto max-w-[760px] px-8 pt-6 pb-8 @max-[720px]/app:px-4 @max-[720px]/app:pt-4">
            <button type="button" onClick={() => setParams({})} className="mb-3 hidden items-center gap-1.5 font-medium text-ink2 @max-[720px]/app:inline-flex"><ArrowLeft size={16} />Inbox</button>
            <div className="flex items-center gap-2 text-ink3">
              <AgentName id={item.agent} size={22} /><span>asked {item.when} ago</span>
            </div>
            <h2 className="mt-3 text-title font-semibold text-balance">{item.title}</h2>
            <p className="mt-1 text-ink2">{item.who}</p>
            {item.id === 'offer' ? <OfferBody decision={done.offer} unsaved={unsaved} /> : item.id === 'login' ? <TakeoverBody /> : <OtherBody id={item.id} />}
          </div>
        </div>
        {unsaved && item.id === 'offer' ? (
          <footer role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t-2 border-never bg-surface px-8 py-4 @max-[720px]/app:px-4">
            <CircleAlert size={20} className="shrink-0 self-start text-never" />
            <p className="min-w-0 flex-1 basis-64"><b className="block font-semibold">Your approval was not saved, so no offer was sent</b><span className="text-ink2">The audit trail did not answer at 09:40. Nothing is sent without a saved signature. You have until 16:00.</span></p>
            <div className="flex gap-2"><Retry onClick={() => { decide('offer', 'approved'); clear(); }} /><Button onClick={clear}>Not now</Button></div>
          </footer>
        ) : <footer className="flex flex-wrap items-center gap-2 border-t border-line bg-surface px-8 py-4 @max-[720px]/app:px-4">
          {done[item.id] ? (
            <>
              <CircleCheck size={20} className="text-allow" />
              <span className="font-medium">{done[item.id] === 'approved' ? 'Approved. The agent has picked the task back up.' : 'Declined. The agent has stopped and noted why.'}</span>
              <Button className="ml-auto" onClick={() => decide(item.id)}>Undo</Button>
            </>
          ) : item.id === 'login' ? (
            <><LinkButton to="/browser" variant="primary" icon={MonitorUp}>Take over the browser</LinkButton><Button>Hand to a colleague</Button></>
          ) : (
            <>
              <Button variant="primary" icon={Check} onClick={() => decide(item.id, 'approved')}>{item.id === 'offer' ? 'Approve €480,000' : 'Approve'}</Button>
              <Button icon={X} onClick={() => decide(item.id, 'declined')}>Decline</Button>
              <Button variant="ghost" className="@max-[720px]/app:hidden">Ask the agent a question</Button>
              <span className="ml-auto text-sm text-ink3 @max-[720px]/app:hidden">{item.id === 'offer' ? 'You sign as Credit officer' : 'Recorded in the audit trail'}</span>
            </>
          )}
        </footer>}
        </>}
      </section>
    </div>
  );
}

function Facts({ rows }: { rows: [string, string, string?][] }) {
  return (
    <dl className="border-t border-line">
      {rows.map(([k, v, src]) => (
        <div key={k} className="grid grid-cols-[180px_1fr_auto] gap-3 border-b border-line py-3 @max-[720px]/app:grid-cols-[120px_1fr]">
          <dt className="text-ink3">{k}</dt><dd className="num font-medium">{v}</dd>{src && <dd className="text-sm text-ink3 @max-[720px]/app:hidden">{src}</dd>}
        </div>
      ))}
    </dl>
  );
}

function OfferBody({ decision, unsaved }: { decision?: Decision; unsaved?: boolean }) {
  return (
    <>
      <div className="mt-5 rounded-xl bg-askwash px-4 pt-4 pb-4">
        <p className="font-medium text-ask">This is €230,000 over what Credit Memo may offer alone</p>
        <div className="relative mt-3 h-2.5" role="img" aria-label="Limit 250,000 euro, requested 480,000 euro">
          <span className="auth-ask absolute inset-y-0 right-0 left-[52.6%] rounded-r-[3px]" />
          <span className="auth-alone absolute inset-y-0 left-0 w-[52.1%] rounded-l-[3px]" />
        </div>
        <div className="num mt-1.5 flex text-sm text-ink2"><span className="w-[52.1%] text-right">€250,000 limit</span><span className="ml-auto font-medium text-ink">€480,000</span></div>
      </div>

      <Section title="What happens if you approve" className="mt-8">
        <Facts rows={[
          ['Facility', 'Revolving credit, €480,000', 'Core Banking'],
          ['Term', '24 months, reviewed yearly'],
          ['Margin', '3.10% over EURIBOR 3M', 'Pricing table B2'],
          ['Security', 'Floating charge over inventory'],
          ['Customer sees', 'Offer in the portal within a minute'],
        ]} />
      </Section>

      <Section title="Why Credit Memo recommends it" className="mt-8">
        <ul className="space-y-3">
          {[
            ['Cash flow covers debt 1.62 times. Policy asks for 1.25.', 'Accounts 2025, page 14'],
            ['No sanctions or PEP matches for 4 owners and 3 directors.', 'Sanctions Screening, 09:19'],
            ['Turnover on our accounts rose 11% in a year.', 'Core Banking, 24 months'],
          ].map(([t, src]) => (
            <li key={t} className="flex gap-3"><Check size={16} className="mt-0.5 shrink-0 text-allow" /><span>{t} <span className="inline-flex items-center gap-1 text-sm text-brandink"><FileText size={12} />{src}</span></span></li>
          ))}
          <li className="flex gap-3"><Clock size={16} className="mt-0.5 shrink-0 text-ask" /><span>One customer buys 38% of its volume. The memo suggests a yearly review instead of a decline.</span></li>
        </ul>
      </Section>

      <Section title="Signatures" className="mt-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3"><Person name="Jonas Feld" size={28} /><span><b className="font-medium">Jonas Feld</b><span className="block text-sm text-ink3">Relationship manager</span></span><Badge tone="allow" icon={Check}>Signed 09:34</Badge></div>
          <div className="flex items-center gap-3"><Person name="Elin Strand" size={28} /><span><b className="font-medium">You</b><span className="block text-sm text-ink3">Credit officer, up to €750,000</span></span>{unsaved ? <Badge tone="never" icon={CircleAlert}>Not saved</Badge> : decision ? <Badge tone={decision === 'approved' ? 'allow' : 'never'} icon={decision === 'approved' ? Check : X}>{decision === 'approved' ? 'Signed just now' : 'Declined just now'}</Badge> : <Badge tone="ask">Waiting</Badge>}</div>
        </div>
      </Section>
      <Link to="/tasks/fjordline" className="mt-6 inline-block font-medium text-brandink hover:underline">Open the full task</Link>
    </>
  );
}

function TakeoverBody() {
  return (
    <>
      <p className="mt-4 max-w-[62ch]">The Land Registry asks for BankID, which only a person can give. Sign in and the agent carries on from the same page. It never sees your code.</p>
      <div className="mt-5 overflow-hidden rounded-xl border border-line2"><PortalPreview compact /></div>
      <Section title="What the agent does after you sign in" className="mt-8">
        <ol className="list-decimal space-y-1.5 pl-6 marker:text-ink3 [&_li]:pl-1">
          <li>Finds the title for Hallberg’s warehouse in Norrtälje</li>
          <li>Downloads the ownership extract to the case archive</li>
          <li>Signs out and closes the browser</li>
        </ol>
      </Section>
    </>
  );
}

const OTHER: Record<string, { lead: string; rows: [string, string, string?][] }> = {
  sar: { lead: 'Four accounts opened within nine days received 61 deposits just under €10,000, then sent the money to one recipient. The draft report is ready to file.', rows: [['Total received', '€581,400', 'Core Banking'], ['Accounts', '4, same address'], ['Pattern', 'Structuring'], ['Report', '6 pages, 23 sources'], ['File by', '18 Dec 2026, 05:10']] },
  learn: { lead: 'Your team repaired 14 payments the same way: taking the BIC from the IBAN when the bank code is missing. Payment Repair can do this itself.', rows: [['Would have fixed', '212 of 218 past cases', 'Replayed on 90 days'], ['Would have got wrong', '0'], ['Still asks about', '6 closed banks'], ['Change', 'One paragraph in its instructions']] },
  budget: { lead: 'AML Triage is using more tokens because alerts rose 31% after the new monitoring rules went live on 8 December.', rows: [['Now', '148M of 170M tokens'], ['Asked for', '200M tokens a month'], ['Forecast', '193M by 31 December'], ['If declined', 'The agent stops around 22 December']] },
};
function OtherBody({ id }: { id: string }) {
  const o = OTHER[id];
  return <><p className="mt-4 mb-6 max-w-[62ch]">{o.lead}</p><Facts rows={o.rows} /></>;
}
