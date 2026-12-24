import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Database, FileText, Folder, Globe, Library, Search, TriangleAlert, Upload } from 'lucide-react';
import { AgentName, Button, Checkbox, cx, LinkButton, Panel, Segmented, Toggle, useToggle } from '../ui/kit';

const PLACES = [[Library, 'SharePoint', 'Connected'], [Upload, 'Upload files', 'Up to 200'], [Globe, 'Confluence', 'Sign in'], [Database, 'Database', 'Tables']] as const;
const FOLDERS: [string, number, string][] = [['Lending policies', 42, 'Everyone in SME Lending'], ['Collateral handbook', 17, 'Everyone in SME Lending'], ['Pricing 2026', 5, 'Credit officers only'], ['Archive before 2024', 311, 'Everyone in SME Lending'], ['Board minutes', 28, 'Board office only']];

/** Connecting knowledge: where it is, what to take, who may see it. The right side proves it works before anything is saved. */
export function KnowledgeNew() {
  const [place, setPlace] = useState('SharePoint');
  const [take, setTake] = useState(['Lending policies', 'Collateral handbook', 'Pricing 2026']);
  const [fresh, setFresh] = useState<'hour' | 'day' | 'hand'>('day');
  const [done, setDone] = useState(false);
  const rights = useToggle(true), hide = useToggle(true);
  const docs = FOLDERS.filter(([n]) => take.includes(n)).reduce((s, [, n]) => s + n, 0);
  const old = take.includes('Archive before 2024');
  return (
    <div className="scroll h-full [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[1160px] px-8 pt-6 pb-14 @max-[720px]/app:px-4">
        <Link to="/knowledge" className="inline-flex items-center gap-1.5 text-sm text-ink3 hover:text-ink"><ArrowLeft size={14} />Knowledge</Link>
        <h1 className="mt-3 text-title font-semibold">Connect a source</h1>
        <div className="mt-6 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-12 @max-[1180px]/app:grid-cols-1">
          <div className="space-y-10">
            <section>
              <h2 className="mb-3 text-lg font-semibold">Where is it?</h2>
              <div className="grid grid-cols-4 gap-3 @max-[720px]/app:grid-cols-2" role="radiogroup" aria-label="Where is it?">{PLACES.map(([I, n, s]) => <button key={n} type="button" role="radio" aria-checked={place === n} onClick={() => setPlace(n)} className={cx('rounded-xl border px-4 py-3 text-left', place === n ? 'border-brand bg-brandwash' : 'border-line bg-card hover:border-line2')}><I size={20} className={place === n ? 'text-brandink' : 'text-ink3'} /><span className="mt-2 block font-medium">{n}</span><span className="block text-sm text-ink3">{s}</span></button>)}</div>
            </section>
            <section>
              <h2 className="mb-1 text-lg font-semibold">What should agents read?</h2>
              {place === 'SharePoint' ? (
                <ul className="mt-2 border-t border-line">{FOLDERS.map(([n, c, w]) => { const on = take.includes(n); return <li key={n} className="border-b border-line"><button type="button" role="checkbox" aria-checked={on} onClick={() => setTake(on ? take.filter((x) => x !== n) : [...take, n])} className="flex w-full items-center gap-3 px-1 py-3 text-left hover:bg-sunken"><Checkbox on={on} label={on ? 'Chosen' : 'Not chosen'} /><Folder size={16} className="shrink-0 text-ink3" /><span className="min-w-0 flex-1"><span className="block font-medium">{n}</span><span className="block text-sm text-ink3">{w}</span></span><span className="num text-sm text-ink3">{c} documents</span></button></li>; })}</ul>
              ) : <p className="mt-2 rounded-xl border border-dashed border-line2 px-4 py-8 text-center text-ink3">Mockup: choose SharePoint to see the next steps.</p>}
            </section>
            <section>
              <h2 className="mb-1 text-lg font-semibold">Who may see it?</h2>
              <ul className="border-t border-line">
                <li className="flex items-center gap-4 border-b border-line py-3"><span className="min-w-0 flex-1"><span className="block font-medium">Follow the access rights in {place}</span><span className="block text-sm text-ink3">An agent sees only what the person it works for may open.</span></span><Toggle {...rights} label="Follow access rights" /></li>
                <li className="flex items-center gap-4 border-b border-line py-3"><span className="min-w-0 flex-1"><span className="block font-medium">Hide personal and card numbers</span><span className="block text-sm text-ink3">Replaced before anything reaches a model.</span></span><Toggle {...hide} label="Hide personal and card numbers" /></li>
                <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3"><span className="min-w-0 flex-1 basis-52"><span className="block font-medium">Look for changes</span><span className="block text-sm text-ink3">A deleted document is forgotten at the next look.</span></span><Segmented size="sm" label="Look for changes" value={fresh} onChange={setFresh} options={[{ value: 'hour', label: 'Hourly' }, { value: 'day', label: 'Daily' }, { value: 'hand', label: 'By hand' }]} /></li>
              </ul>
            </section>
          </div>

          <aside>
            <Panel className="rounded-2xl px-6 pt-5 pb-6">
              <h2 className="text-xl font-semibold">{docs ? `Agents can answer from ${docs} documents` : 'Choose a folder to begin'}</h2>
              {docs > 0 && <>
                <div className="mt-4 flex h-10 items-center gap-3 rounded-lg border border-line2 bg-surface px-3"><Search size={16} className="shrink-0 text-ink3" /><span className="truncate">What security do we need above €200,000?</span></div>
                <div className="mt-3 rounded-xl bg-canvas px-4 py-3"><p>A floating charge over inventory, or a personal guarantee from every owner above 25%.</p><p className="mt-1.5 flex items-center gap-1.5 text-sm text-brandink"><FileText size={14} />Collateral handbook, page 8</p></div>
                <h3 className="mt-6 mb-1 font-semibold">Worth fixing first</h3>
                <ul className="border-t border-line">
                  {([...(old ? [['311 documents are older than your 2026 policy', 'Agents may quote rules you have replaced.']] : []), ['2 documents disagree on the guarantee limit', 'Handbook says 25%, memo of 3 March says 20%.'], ['3 scans cannot be read', 'Ask for the original files, or leave them out.']] as [string, string][]).map(([t, s]) => <li key={t} className="flex gap-3 border-b border-line py-3"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-ask" /><span><span className="block font-medium">{t}</span><span className="block text-sm text-ink3">{s}</span></span></li>)}
                </ul>
                <h3 className="mt-6 mb-3 font-semibold">Who will use it</h3>
                <div className="space-y-3"><AgentName id="credit-memo" size={26} /><AgentName id="covenant-watch" size={26} /></div>
              </>}
              <div className="mt-6 border-t border-line pt-5">{done ? <div className="flex items-center justify-between gap-3"><p className="flex items-center gap-2 font-medium"><Check size={16} className="text-allow" />Reading now, about 4 minutes</p><LinkButton to="/knowledge">Done</LinkButton></div> : <Button variant="primary" className="w-full" disabled={!docs || place !== 'SharePoint'} onClick={() => setDone(true)}>Connect {docs || 'no'} documents</Button>}</div>
            </Panel>
          </aside>
        </div>
      </div>
    </div>
  );
}
