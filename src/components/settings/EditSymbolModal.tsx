// 编辑标的：代码（仅自定义可改）+ 名称 + 默认风险/盈亏比
// 改代码时同步迁移 symbolInputs 缓存和 lastSymbol
import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import NumberInput from '../ui/NumberInput';
import { useSettings } from '../../hooks/useSettings';
import { useSymbolInputs, useSymbols } from '../../hooks/useSymbols';
import { DEFAULT_SYMBOLS, type SymbolPreset } from '../../types/symbol';

interface Props {
  open: boolean;
  onClose: () => void;
  symbol: SymbolPreset | null;
}

export default function EditSymbolModal({ open, onClose, symbol }: Props) {
  const { symbols, updateSymbol } = useSymbols();
  const [, setInputsMap] = useSymbolInputs();
  const [settings, setSettings] = useSettings();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [risk, setRisk] = useState<number | ''>(1);
  const [rr, setRr] = useState<number | ''>(2);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!symbol) return;
    setCode(symbol.symbol);
    setName(symbol.name ?? '');
    setRisk(symbol.defaultRiskPercent);
    setRr(symbol.defaultRR);
    setError('');
  }, [symbol?.symbol]);

  if (!symbol) return null;

  const isPreset = DEFAULT_SYMBOLS.some((d) => d.symbol === symbol.symbol);

  const onSave = () => {
    const newCode = code.trim().toUpperCase();
    if (!isPreset) {
      if (!/^[A-Z]{1,6}$/.test(newCode)) {
        setError('代码须为 1-6 位英文字母');
        return;
      }
      if (
        newCode !== symbol.symbol &&
        symbols.some((s) => s.symbol === newCode)
      ) {
        setError('代码已存在');
        return;
      }
    }
    if (typeof risk !== 'number' || risk < 0.1 || risk > 5) {
      setError('风险需在 0.1 - 5 之间');
      return;
    }
    if (typeof rr !== 'number' || rr < 1 || rr > 5) {
      setError('盈亏比需在 1 - 5 之间');
      return;
    }

    const finalCode = isPreset ? symbol.symbol : newCode;

    // 迁移 symbolInputs 缓存 + 当前 lastSymbol
    if (finalCode !== symbol.symbol) {
      setInputsMap((prev) => {
        if (!prev[symbol.symbol]) return prev;
        const { [symbol.symbol]: oldEntry, ...rest } = prev;
        return { ...rest, [finalCode]: oldEntry };
      });
      if (settings.lastSymbol === symbol.symbol) {
        setSettings((p) => ({ ...p, lastSymbol: finalCode }));
      }
    }

    updateSymbol(symbol.symbol, {
      symbol: finalCode,
      name: name.trim() || undefined,
      defaultRiskPercent: risk,
      defaultRR: rr
    });

    onClose();
  };

  const titleNode = `编辑 ${symbol.symbol}`;

  return (
    <Modal open={open} onClose={onClose} title={titleNode}>
      <div className="space-y-4">
        <label className="block">
          <div className="text-xs text-white/55 mb-1.5 flex items-center justify-between">
            <span>代码</span>
            {isPreset && <span className="text-white/30">预设不可改</span>}
          </div>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            disabled={isPreset}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-3 text-base font-medium uppercase tracking-wider focus:outline-none focus:border-accent/70 disabled:opacity-50"
          />
        </label>

        <label className="block">
          <div className="text-xs text-white/55 mb-1.5 flex items-center justify-between">
            <span>名称</span>
            <span className="text-white/30">可选 · 仅备注用</span>
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="纳指 100 / 三倍纳指 …"
            className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-accent/70"
          />
        </label>

        <NumberInput
          label="默认风险"
          hint="0.1 – 5"
          suffix="%"
          step={0.5}
          min={0.1}
          max={5}
          value={risk}
          onChange={setRisk}
        />
        <NumberInput
          label="默认盈亏比"
          hint="1 – 5"
          suffix=":1"
          step={0.5}
          min={1}
          max={5}
          value={rr}
          onChange={setRr}
        />

        {error && <p className="text-xs text-bad">{error}</p>}

        <button
          type="button"
          onClick={onSave}
          className="w-full py-3 rounded-xl bg-accent text-white font-semibold active:opacity-85"
        >
          保存
        </button>
      </div>
    </Modal>
  );
}
