// 计算器页：标的胶囊 + ORB 表单 + 结果卡
// 数据流：
//   Settings (account/hkdRate)        → 全局
//   Symbols + symbolInputs[symbol]    → 标的级别
//   表单变更 → 写回 symbolInputs[symbol] → localStorage
import { useMemo, useState } from 'react';
import SymbolPicker from '../components/calculator/SymbolPicker';
import AddSymbolModal from '../components/calculator/AddSymbolModal';
import ORBForm from '../components/calculator/ORBForm';
import ORBResultCard from '../components/calculator/ORBResultCard';
import EntryDecisionCard from '../components/calculator/EntryDecisionCard';
import SaveTradeAction from '../components/calculator/SaveTradeAction';
import DualClock from '../components/time/DualClock';
import SessionCountdown from '../components/time/SessionCountdown';
import MarketStatusBanner from '../components/time/MarketStatusBanner';
import { useSettings } from '../hooks/useSettings';
import {
  emptyFormFor,
  useSymbolInputs,
  useSymbols,
  type SymbolFormState
} from '../hooks/useSymbols';
import { computePlan, detectSignal } from '../lib/orb';

export default function CalculatorPage() {
  const [settings, setSettings] = useSettings();
  const { symbols, addSymbol } = useSymbols();
  const [inputsMap, setInputsMap] = useSymbolInputs();
  const [addOpen, setAddOpen] = useState(false);

  const currentSym = settings.lastSymbol;
  const preset =
    symbols.find((s) => s.symbol === currentSym) ?? symbols[0];

  // 当前标的的表单状态（缓存里没有就用 preset 默认）
  const formState: SymbolFormState =
    inputsMap[currentSym] ?? emptyFormFor(preset);

  const updateForm = (patch: Partial<SymbolFormState>) => {
    setInputsMap((prev) => ({
      ...prev,
      [currentSym]: { ...formState, ...patch }
    }));
  };

  const switchSymbol = (sym: string) => {
    setSettings((prev) => ({ ...prev, lastSymbol: sym }));
    // 若该标的从未填写过，初始化为 preset 默认
    setInputsMap((prev) => {
      if (prev[sym]) return prev;
      const p = symbols.find((s) => s.symbol === sym);
      if (!p) return prev;
      return { ...prev, [sym]: emptyFormFor(p) };
    });
  };

  // 实时方向（即使股数为 0 也要显示）
  const signal = detectSignal(
    typeof formState.orHigh === 'number' ? formState.orHigh : NaN,
    typeof formState.orLow === 'number' ? formState.orLow : NaN,
    typeof formState.breakoutPrice === 'number' ? formState.breakoutPrice : NaN
  );

  const plan = useMemo(
    () =>
      computePlan({
        accountUsd: settings.accountUsd,
        riskPercent:
          typeof formState.riskPercent === 'number'
            ? formState.riskPercent
            : 0,
        rewardRatio:
          typeof formState.rewardRatio === 'number'
            ? formState.rewardRatio
            : 0,
        orHigh: typeof formState.orHigh === 'number' ? formState.orHigh : NaN,
        orLow: typeof formState.orLow === 'number' ? formState.orLow : NaN,
        breakoutPrice:
          typeof formState.breakoutPrice === 'number'
            ? formState.breakoutPrice
            : NaN,
        hkdRate: settings.hkdRate
      }),
    [settings.accountUsd, settings.hkdRate, formState]
  );

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">ORB 计算器</h1>
        <p className="text-white/50 text-sm mt-0.5">
          {currentSym} · 5 分钟突破
        </p>
      </header>

      <div className="space-y-2">
        <DualClock />
        <MarketStatusBanner />
        <SessionCountdown />
      </div>

      <SymbolPicker
        symbols={symbols}
        value={currentSym}
        onChange={switchSymbol}
        onAddCustom={() => setAddOpen(true)}
      />

      <ORBForm
        state={formState}
        onChange={updateForm}
        signal={signal}
        accountUsd={settings.accountUsd}
      />

      <ORBResultCard plan={plan} accountUsd={settings.accountUsd} />

      <EntryDecisionCard
        key={currentSym}
        plan={plan}
        accountUsd={settings.accountUsd}
        hkdRate={settings.hkdRate}
        slippageTolerancePct={settings.slippageTolerancePct}
        yellowCeilingPct={settings.yellowCeilingPct}
        maxRiskMultiple={settings.maxRiskMultiple}
      />

      <SaveTradeAction
        symbol={currentSym}
        orHigh={formState.orHigh}
        orLow={formState.orLow}
        plan={plan}
      />

      <AddSymbolModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        existingSymbols={symbols.map((s) => s.symbol)}
        onAdd={(p) => {
          addSymbol(p);
          // 自动切换到新标的
          setSettings((prev) => ({ ...prev, lastSymbol: p.symbol }));
        }}
      />
    </div>
  );
}
