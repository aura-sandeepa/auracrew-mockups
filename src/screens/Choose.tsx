import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { buildRoute, IDEAS, readText, shapeOf, suggest } from '../flows';
import { Button, cx, Page, Panel, Section } from '../ui/kit';
import { RouteKey, RouteMap } from '../ui/RouteMap';
import { Seal } from '../ui/Seal';
import { JobCard, ownJob, toolsFor } from './NewAgent';

const COMPARE: [string, string, string][] = [
  ['What is it?', 'A worker with one job', 'A route the work takes'],
  ['Who picks the next step?', 'The agent does', 'You did, in advance'],
  ['Can it branch or repeat?', 'It goes back and forth as it likes', 'Yes, where you drew it: side by side, only if, back, stop'],
  ['The same case twice', 'May be worked out differently', 'Always takes the same way'],
  ['Good for', 'Reading, judging, writing, answering', 'Order, approvals, deadlines, proof'],
  ['Models and tools', 'It has its own', 'Its agents bring theirs. A system step has one tool'],
];
const EXAMPLES: [label: string, text: string][] = [
  ['Answer a question', 'Answer questions from branches about our mortgage rules and name the page'],
  ['Watch the news', 'Search the news each morning for the companies we lend to'],
  ['Pay a claim', IDEAS[0].goal],
  ['Open an account', IDEAS[1].goal],
];
const PICKS: [number, number, number] = [0, 1, 0];
const CLAIM = buildRoute(IDEAS[0], PICKS).map((s) => (s.kind === 'agent' && !s.by ? { ...s, by: 'new' } : s));

/** Say what you need; Aura says which one it is and why, and carries the words along. */
export function Choose() {
  const navigate = useNavigate();
  const [text, setText] = useState(EXAMPLES[2][1]);
  const said = text.trim(), { flow, why } = suggest(text), idea = IDEAS.find((x) => x.goal === said) ?? readText(text);
  const route = buildRoute(idea, PICKS), job = ownJob(text);
  return (
    <Page title="What do you need done?" sub="Write it down. Aura tells you if it takes an agent or a SmartFlow.">
      <div className="grid grid-cols-[minmax(0,1fr)_428px] items-start gap-12 @max-[1100px]/app:grid-cols-1">
        <div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label="What do you need done?" placeholder="Check each home claim and pay the small ones" className="field-sizing-content block min-h-[108px] w-full resize-none rounded-2xl border border-line2 bg-card px-5 py-4 text-xl leading-7 outline-none placeholder:text-ink3 focus:border-brand" />
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm text-ink3">Examples</span>{EXAMPLES.map(([l, t]) => <button key={l} type="button" aria-pressed={t === text} onClick={() => setText(t)} className={cx('h-9 rounded-lg border px-4 text-sm', t === text ? 'border-brand bg-brandwash font-medium' : 'border-line text-ink2 hover:border-line2')}>{l}</button>)}</div>
          {said && (
            <div role="status" className="mt-8">
              <h2 className="text-2xl leading-7 font-semibold">{flow ? 'This is a SmartFlow' : 'This is an agent'}</h2>
              <p className="mt-1 text-ink2">{flow ? 'You fix the way the work goes. Agents do some of the steps.' : 'You give it a job. It works out how to do it.'}</p>
              <ul className="mt-4 space-y-2">{why.map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-allow" />{x}</li>)}</ul>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="primary" className="h-10 px-5" onClick={() => navigate(flow ? '/smartflows/new/describe' : '/agents/new/describe', { state: { text } })}>{flow ? 'Make this SmartFlow' : 'Make this agent'}<ArrowRight size={16} /></Button>
                <Button variant="ghost" className="h-10" onClick={() => navigate(flow ? '/agents/new/describe' : '/smartflows/new/describe', { state: { text } })}>{flow ? 'Make an agent instead' : 'Make a SmartFlow instead'}</Button>
              </div>
            </div>
          )}
        </div>
        {!said ? null : flow ? <Panel className="rounded-2xl bg-canvas px-6 pt-5 pb-5 @max-[720px]/app:px-4"><h2 className="text-center font-semibold">{route.length} steps</h2><p className="mb-4 text-center text-sm text-ink3">{shapeOf(route) || 'One after another'}</p><RouteMap route={route} flow={idea} /></Panel> : <JobCard job={job} tools={toolsFor(job)} />}
      </div>

      <Section title="Agents work inside SmartFlows" className="mt-16">
        <div className="grid grid-cols-2 gap-6 @max-[900px]/app:grid-cols-1">
          <Panel className="flex flex-col rounded-2xl p-6"><h3 className="text-xl font-semibold">An agent, on its own</h3><p className="mt-0.5 text-ink2">Ask it, and it finds its own way to an answer.</p><div className="mt-5 flex flex-1 items-center rounded-xl bg-canvas px-4 py-6"><AgentPicture /></div></Panel>
          <Panel className="flex flex-col rounded-2xl p-6"><h3 className="text-xl font-semibold">The same agent, in a SmartFlow</h3><p className="mt-0.5 text-ink2">Claims Triage does one step. Rules, people and systems do the rest.</p><div className="mt-5 rounded-xl bg-canvas px-4 pt-5 pb-4 @max-[720px]/app:px-2"><RouteMap route={CLAIM} flow={IDEAS[0]} sel="check" /><RouteKey route={CLAIM} /></div></Panel>
        </div>
      </Section>

      <Section title="Side by side" className="mt-12">
        <table className="w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-6 [&_td]:align-top [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
          <thead><tr><th className="w-[26%]"><span className="sr-only">Question</span></th><th className="w-[34%]">Agent</th><th>SmartFlow</th></tr></thead>
          <tbody>{COMPARE.map(([q, a, b]) => <tr key={q}><td className="text-ink3">{q}</td><td>{a}</td><td>{b}</td></tr>)}</tbody>
        </table>
      </Section>
    </Page>
  );
}

function AgentPicture() {
  const side = (items: string[], cls: string) => <span className={cx('flex min-w-0 flex-1 flex-col gap-3', cls)}>{items.map((x) => <span key={x} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm">{x}</span>)}</span>;
  return (
    <div className="w-full">
      <p className="mx-auto w-fit rounded-xl rounded-br-md bg-select px-4 py-2 text-center">“Is this water damage covered?”</p>
      <div className="mt-6 flex items-center justify-center gap-4 @max-[720px]/app:gap-2">
        {side(['Reads the policy', 'Looks at the photos'], 'items-end')}
        <span className="flex shrink-0 flex-col items-center gap-1.5"><Seal name="Claims Triage" hue={95} size={76} /><b className="font-semibold whitespace-nowrap">Claims Triage</b></span>
        {side(['Checks past claims', 'Asks you if unsure'], 'items-start')}
      </div>
      <p className="mt-6 text-center text-sm text-ink3">In whatever order helps, until it has an answer</p>
    </div>
  );
}
