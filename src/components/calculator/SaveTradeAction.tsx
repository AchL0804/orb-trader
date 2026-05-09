// 一键保存当前 ORB 计划为日记记录
// 仅写入计划字段；实际入场/出场/盈亏在「日记」Tab 编辑
import { useState } from 'react';
import { useTrades } from '../../hooks/useTrades';
import { buildTradeFromPlan } from '../../lib/tradeFromPlan';
import type { ORBPlan } from '../../lib/orb';

interface Props {
  symbol: string;
  orHigh: number | '';
  orLow: number | '';
  plan: ORBPlan;
}

export default function SaveTradeAction({ symbol, orHigh, orLow, plan }: Props) {
  const { addTrade } = useTrades();
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const canSave = plan.signal !== 'none' && plan.shares > 0 && plan.direction !== null;

  const onSave = () => {
    const t = buildTradeFromPlan(symbol, orHigh, orLow, plan);
    if (!t) return;
    addTrade(t);
    setSavedAt(Date.now());
    window.setTimeout(() => setSavedAt(null), 2500);
  };

  const justSaved = savedAt != null;

  let className: string;
  let label: string;
  if (justSaved) {
    className = 'bg-ok/15 text-ok border border-ok/30';
    label = '✓ 已保存到日记';
  } else if (canSave) {
    className = 'bg-accent text-white active:opacity-85';
    label = '保存到日记';
  } else {
    className =
      'bg-white/[0.04] text-white/30 border border-white/10 cursor-not-allowed';
    label = '需要有效的 ORB 计划';
  }

  return (
    <button
      type="button"
      onClick={onSave}
      disabled={!canSave || justSaved}
      className={`w-full py-3 rounded-2xl font-semibold transition-colors ${className}`}
    >
      {label}
    </button>
  );
}
