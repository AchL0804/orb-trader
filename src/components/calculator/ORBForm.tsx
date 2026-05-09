// ORB 表单：OR 高/低 + 突破收盘价 + 风险参数
// 突破收盘价输入时实时显示 做多/做空/暂无信号
import NumberInput from '../ui/NumberInput';
import type { Signal } from '../../lib/orb';
import type { SymbolFormState } from '../../hooks/useSymbols';

interface Props {
  state: SymbolFormState;
  onChange: (next: Partial<SymbolFormState>) => void;
  signal: Signal;
  accountUsd: number;
}

function SignalBadge({ signal }: { signal: Signal }) {
  if (signal === 'long') {
    return (
      <span className="inline-flex items-center gap-1 text-ok text-xs font-semibold">
        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
          <path d="M6 1.5L10 7H7v3.5H5V7H2L6 1.5z" />
        </svg>
        做多信号
      </span>
    );
  }
  if (signal === 'short') {
    return (
      <span className="inline-flex items-center gap-1 text-bad text-xs font-semibold">
        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
          <path d="M6 10.5L2 5h3V1.5h2V5h3L6 10.5z" />
        </svg>
        做空信号
      </span>
    );
  }
  return <span className="text-white/40 text-xs">区间内 · 暂无信号</span>;
}

export default function ORBForm({ state, onChange, signal, accountUsd }: Props) {
  const orInvalid =
    typeof state.orHigh === 'number' &&
    typeof state.orLow === 'number' &&
    state.orHigh <= state.orLow;

  return (
    <div className="space-y-3">
      {/* OR 区间 */}
      <div className="grid grid-cols-2 gap-3">
        <NumberInput
          label="OR 高"
          prefix="$"
          placeholder="0.00"
          value={state.orHigh}
          onChange={(v) => onChange({ orHigh: v })}
          status={orInvalid ? 'bad' : 'normal'}
        />
        <NumberInput
          label="OR 低"
          prefix="$"
          placeholder="0.00"
          value={state.orLow}
          onChange={(v) => onChange({ orLow: v })}
          status={orInvalid ? 'bad' : 'normal'}
        />
      </div>
      {orInvalid && (
        <p className="text-xs text-bad">OR 高必须大于 OR 低</p>
      )}

      {/* 突破收盘价 + 实时信号 */}
      <NumberInput
        label={
          <span className="flex items-center gap-2">
            突破收盘价 <SignalBadge signal={signal} />
          </span>
        }
        prefix="$"
        placeholder="0.00"
        size="lg"
        value={state.breakoutPrice}
        onChange={(v) => onChange({ breakoutPrice: v })}
        status={signal === 'long' ? 'ok' : signal === 'short' ? 'bad' : 'normal'}
      />

      {/* 风险参数 */}
      <div className="grid grid-cols-2 gap-3">
        <NumberInput
          label="风险"
          hint="0.1 – 5"
          suffix="%"
          placeholder="1.0"
          min={0.1}
          max={5}
          step={0.5}
          value={state.riskPercent}
          onChange={(v) => onChange({ riskPercent: typeof v === 'number' ? v : 0 })}
        />
        <NumberInput
          label="盈亏比"
          hint="1 – 5"
          suffix=":1"
          placeholder="2.0"
          min={1}
          max={5}
          step={0.5}
          value={state.rewardRatio}
          onChange={(v) => onChange({ rewardRatio: typeof v === 'number' ? v : 0 })}
        />
      </div>

      <p className="text-xs text-white/40">
        账户资金 ${accountUsd.toLocaleString('en-US')} · 在「设置」修改
      </p>
    </div>
  );
}
