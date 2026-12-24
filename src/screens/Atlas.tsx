import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AGENTS, type Agent } from '../data';
import { cx, MandateStrip, MoreLink, Risk, Section, Stat, Status } from '../ui/kit';
import { Seal } from '../ui/Seal';

const BANDS: Agent['risk'][] = ['High', 'Medium', 'Low'];
const share = (a: Agent) => a.mandate.alone / (a.mandate.alone + a.mandate.ask + a.mandate.never);
const size = (a: Agent) => 34 + Math.sqrt(a.tasks) * 0.52;
const TOP: Record<Agent['risk'], number> = { High: 0, Medium: 236, Low: 426 };
const TALL: Record<Agent['risk'], number> = { High: 236, Medium: 190, Low: 128 };

/** Agents with similar autonomy take turns in two lanes, and move right just enough that names never touch. */
function place(band: Agent['risk']) {
  const list = AGENTS.filter((a) => a.risk === band).sort((a, b) => share(a) - share(b));
  const lanes = band === 'Low' ? [0.42] : [0.3, 0.74];
  const half = (a: Agent) => Math.max(size(a), a.name.length * 6.6) / 2 / 6.4; // percent of the 640px minimum width
  const last: { x: number; a: Agent }[] = [];
  return list.map((a, i) => {
    const lane = i % lanes.length;
    const prev = last[lane];
    const x = Math.max(4 + ((share(a) - 0.3) / 0.7) * 88, prev ? prev.x + half(prev.a) + half(a) + 2 : 0);
    last[lane] = { x, a };
    return { a, x, y: TOP[band] + TALL[band] * lanes[lane] };
  });
}
const SPOTS = BANDS.flatMap(place);

const TEAMS: [string, number, number, string, string][] = [['Financial Crime', 2, 5190, '229M', '6%'], ['Shared', 3, 18573, '114M', '1%'], ['SME Lending', 2, 676, '115M', '16%'], ['Payments', 1, 2741, '52M', '8%'], ['Cards', 1, 1188, '44M', '14%'], ['Finance', 1, 58, '31M', '9%'], ['Retail', 2, 640, '27M', '22%']];

export function AtlasBody() {
  const [sel, setSel] = useState('payment-repair');
  const a = AGENTS.find((x) => x.id === sel)!;
  return (
    <>
      <div className="flex flex-wrap gap-x-12 gap-y-4">
        <Stat label="Agents" value="12" delta="+2 this month" /><Stat label="Tasks, 30 days" value="29,066" delta="+24%" /><Stat label="Finished without help" value="93%" delta="+3 pts" good /><Stat label="Calls refused" value="214" delta="−38" good /><Stat label="Failed a guardrail test" value="1" delta="Early Collections" good={false} />
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_280px] gap-8 @max-[1180px]/app:grid-cols-1">
        <div className="scroll">
          <div className="relative h-[586px] min-w-[640px] rounded-xl border border-line bg-card">
            {BANDS.map((b) => <div key={b} className={cx('absolute inset-x-0', b !== 'High' && 'border-t border-line')} style={{ top: TOP[b], height: TALL[b] }}><span className="absolute top-2.5 left-3.5 text-sm font-semibold text-ink2">{b} risk</span></div>)}
            {SPOTS.map(({ a: x, x: px, y }) => {
              const s = size(x);
              return (
                <button key={x.id} type="button" onClick={() => setSel(x.id)} aria-pressed={sel === x.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${px}%`, top: y }}>
                  <span className={cx('rounded-full', sel === x.id && 'ring-2 ring-brand ring-offset-2 ring-offset-surface')}><Seal name={x.name} hue={x.hue} size={Math.round(s)} working={x.status === 'working'} /></span>
                  <span className={cx('mt-1 text-sm leading-4 whitespace-nowrap', sel === x.id ? 'font-semibold' : 'text-ink2')}>{x.name}</span>
                </button>
              );
            })}
            <div className="absolute inset-x-0 bottom-0 flex h-8 items-center justify-between border-t border-line px-4 text-sm text-ink3"><span>Asks about most things</span><span>Bigger seal, more tasks</span><span>Works alone</span></div>
          </div>
        </div>
        <aside>
          <div className="flex items-center gap-3"><Seal name={a.name} hue={a.hue} size={48} working={a.status === 'working'} /><div><h2 className="text-lg font-semibold">{a.name}</h2><Status status={a.status} /></div></div>
          <p className="mt-3 text-ink2">{a.does}</p>
          <div className="mt-4"><MandateStrip mandate={a.mandate} legend height={8} /></div>
          <dl className="num mt-5 border-t border-line">
            {([['Risk', <Risk key="r" level={a.risk} />], ['Owner', a.owner], ['Model', a.model], ['Tasks, 30 days', a.tasks.toLocaleString('en')], ['Tests passed', a.pass ? `${a.pass}%` : 'Not run'], ['Changed', a.updated]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-line py-2"><dt className="text-ink3">{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="mt-4"><MoreLink to={`/agents/${a.id}/overview`}>Open agent</MoreLink></div>
        </aside>
      </div>

      <Section title="By team" className="mt-10">
        <div className="scroll"><table className="num w-full min-w-[560px] text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_th]:pb-2 [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink3">
          <thead><tr>{['Team', 'Agents', 'Tasks', 'Tokens', 'Asked a person'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{TEAMS.map((r) => <tr key={r[0]}><td className="font-medium"><Link to="/agents" className="hover:text-brandink">{r[0]}</Link></td><td>{r[1]}</td><td>{r[2].toLocaleString('en')}</td><td>{r[3]}</td><td>{r[4]}</td></tr>)}</tbody>
        </table></div>
      </Section>
    </>
  );
}
