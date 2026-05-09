// 美东 / 香港 双时钟
import { useClock } from '../../hooks/useClock';
import { clockParts } from '../../lib/time';

export default function DualClock() {
  const now = useClock();
  const c = clockParts(now);
  return (
    <div className="grid grid-cols-2 gap-2">
      <Clock label="美东" time={c.etTime} sub={c.etTz} />
      <Clock label="香港" time={c.hkTime} sub={c.hkDay} />
    </div>
  );
}

function Clock({ label, time, sub }: { label: string; time: string; sub: string }) {
  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-white/45">{label}</div>
      <div className="num text-2xl font-semibold leading-tight">{time}</div>
      <div className="text-[10px] text-white/40 mt-0.5">{sub}</div>
    </div>
  );
}
