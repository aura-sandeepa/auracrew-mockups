/** Loading states. Each keeps the shape of the finished screen, so nothing jumps when the data arrives. */
import { Bone, BoneRow, Loading } from '../ui/states';
import { cx } from '../ui/kit';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const A = ['58%', '44%', '66%', '50%', '61%', '39%'];

export function HomeTopLoading() {
  return (
    <Loading what="what needs you">
      <Bone w={420} h={28} className="my-1" />
      <div className="mt-5 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 @max-[900px]/app:grid-cols-1 @max-[900px]/app:gap-8">
        <div className="rounded-2xl border border-line2 bg-card p-6 @max-[720px]/app:p-4">
          <div className="flex items-center gap-3"><Bone w={26} h={26} round /><Bone w="38%" /></div>
          <Bone w={220} h={38} className="mt-4" /><Bone w="62%" className="mt-3" />
          <Bone h={18} className="mt-6" /><Bone w="44%" h={10} className="mt-3" />
          <Bone w="88%" className="mt-6" /><Bone w="70%" className="mt-3" />
          <Bone w={134} h={36} className="mt-6" />
        </div>
        <div><Bone w={110} h={15} className="mt-1.5 mb-[18px]" /><ul className="border-t border-line">{range(4).map((i) => <li key={i} className="flex h-[65px] items-center border-b border-line"><BoneRow a={A[i]} b="26%" /></li>)}</ul></div>
      </div>
    </Loading>
  );
}

export function CrewLoading() {
  return (
    <Loading what="what the crew is doing">
      <div className="px-5 pt-5 pb-5"><Bone w={280} h={14} /><Bone h={18} className="mt-5" /><Bone w={240} h={10} className="mt-3" /></div>
      <ul className="grid grid-cols-2 border-t border-line @max-[900px]/app:grid-cols-1">
        {range(4).map((i) => <li key={i} className={cx('flex h-[82px] items-center border-line px-5', i > 1 && 'border-t', i === 1 && '@max-[900px]/app:border-t', i % 2 === 0 && 'border-r @max-[900px]/app:border-r-0')}><BoneRow size={36} a="34%" b={A[i]} /></li>)}
      </ul>
    </Loading>
  );
}

export function InboxListLoading() {
  return <Loading what="your inbox" className="flex-1 px-2"><ul>{range(5).map((i) => <li key={i} className="flex gap-3 px-3 py-4"><Bone w={32} h={32} round /><span className="flex-1 space-y-3"><Bone w="34%" h={9} /><Bone w={['82%', '74%', '88%', '79%', '84%'][i]} /><Bone w="46%" h={9} /><Bone w={96} h={20} /></span></li>)}</ul></Loading>;
}
export function InboxItemLoading() {
  return (
    <Loading what="the request">
      <div className="flex items-center gap-3"><Bone w={22} h={22} round /><Bone w={170} /></div>
      <Bone w="64%" h={24} className="mt-5" /><Bone w="26%" className="mt-3" />
      <Bone h={92} className="mt-6 rounded-xl!" />
      <Bone w={190} h={14} className="mt-10 mb-4" />
      <div className="border-t border-line">{range(5).map((i) => <div key={i} className="grid h-[41px] grid-cols-[180px_1fr] items-center gap-3 border-b border-line @max-[720px]/app:grid-cols-[120px_1fr]"><Bone w="46%" /><Bone w={A[i]} /></div>)}</div>
      <Bone w={210} h={14} className="mt-10 mb-4" />
      <div className="space-y-4">{range(3).map((i) => <Bone key={i} w={['82%', '74%', '68%'][i]} />)}</div>
    </Loading>
  );
}

export function AgentsLoading() {
  return (
    <Loading what="agents">
      <div className="grid grid-cols-3 gap-4 @max-[1100px]/app:grid-cols-2 @max-[720px]/app:grid-cols-1">
        {range(9).map((i) => (
          <div key={i} className="rounded-xl border border-line bg-card p-4">
            <BoneRow size={44} a={A[i % 6]} b="30%" />
            <Bone w="94%" className="mt-5" /><Bone w={A[(i + 2) % 6]} className="mt-3" />
            <Bone h={6} className="mt-6" />
            <div className="mt-4 flex items-center gap-2"><Bone w={20} h={20} round /><Bone w="28%" h={9} /><Bone w="20%" h={9} className="ml-auto" /></div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function SkillListLoading() {
  return <Loading what="skills"><ul>{range(6).map((i) => <li key={i} className="flex items-center gap-3 px-3 py-[18px]"><span className="flex-1 space-y-3"><Bone w={A[i]} /><Bone w="86%" h={9} /></span><Bone w={24} h={24} round /></li>)}</ul></Loading>;
}
export function SkillLoading() {
  return (
    <Loading what="the skill">
      <Bone w={260} h={24} className="mt-1" /><Bone w="58%" className="mt-4" />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_252px] gap-10 @max-[1100px]/app:grid-cols-1">
        <div><div className="border-t border-line">{range(5).map((i) => <div key={i} className="flex h-12 items-center gap-4 border-b border-line"><Bone w={14} /><Bone w={['78%', '64%', '82%', '56%', '71%'][i]} /></div>)}</div><Bone w={150} h={14} className="mt-10 mb-4" /><Bone h={150} className="rounded-xl!" /></div>
        <div className="space-y-8"><div><Bone w={100} h={9} /><Bone w={130} h={22} className="mt-3" /><Bone h={44} className="mt-4" /></div>{range(3).map((i) => <div key={i} className="border-t border-line pt-5"><Bone w={80} h={9} /><Bone w={A[i]} className="mt-3" /></div>)}</div>
      </div>
    </Loading>
  );
}

export function ConnectionsLoading() {
  return (
    <Loading what="connections">
      <Bone w={90} h={14} className="mt-1.5 mb-[18px]" />
      <div className="rounded-xl border border-line bg-card">
        {range(9).map((i) => <div key={i} className={cx('grid h-[54px] grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_130px_110px_96px] items-center gap-4 px-4 @max-[900px]/app:grid-cols-[minmax(0,1fr)_96px]', i > 0 && 'border-t border-line')}><BoneRow square a={['32%', '27%', '38%', '35%', '24%', '33%'][i % 6]} b="20%" />{range(4).map((c) => <Bone key={c} w={['54%', '48%', '70%', '78%'][c]} className={cx(c > 1 && 'ml-auto', c < 3 && '@max-[900px]/app:hidden')} />)}</div>)}
      </div>
    </Loading>
  );
}

export function ArtifactsLoading() {
  return (
    <Loading what="artifacts">
      <div className="grid grid-cols-3 gap-x-6 gap-y-8 @max-[1000px]/app:grid-cols-2 @max-[720px]/app:grid-cols-1">
        {range(6).map((i) => (
          <div key={i} className={cx('flex flex-col', i === 0 && 'col-span-2 row-span-2 @max-[720px]/app:col-span-1')}>
            <div className={cx('rounded-xl border border-line bg-card', i === 0 ? 'min-h-[440px] flex-1 px-8 py-8' : 'h-[204px] px-5 py-5')}>
              <Bone w="72%" h={i === 0 ? 24 : 14} />
              {i === 0 && <div className="mt-8 flex gap-10">{range(3).map((k) => <span key={k} className="w-24 space-y-3"><Bone h={9} /><Bone w="60%" h={20} /></span>)}</div>}
              <div className={cx('space-y-4', i === 0 ? 'mt-10' : 'mt-6')}>{range(i === 0 ? 7 : 4).map((k) => <Bone key={k} w={['92%', '74%', '52%', '66%', '40%', '80%', '58%'][k]} />)}</div>
            </div>
            <BoneRow size={28} a="52%" b="70%" className="mt-3 flex-none px-0.5" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
