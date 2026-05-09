import { useState } from 'react';
import Modal from '../ui/Modal';
import NumberInput from '../ui/NumberInput';
import type { SymbolPreset } from '../../types/symbol';

interface Props {
  open: boolean;
  onClose: () => void;
  existingSymbols: string[];
  onAdd: (preset: SymbolPreset) => void;
}

export default function AddSymbolModal({ open, onClose, existingSymbols, onAdd }: Props) {
  const [sym, setSym] = useState('');
  const [risk, setRisk] = useState<number | ''>(1.0);
  const [rr, setRr] = useState<number | ''>(2.0);
  const [error, setError] = useState<string>('');

  const reset = () => {
    setSym('');
    setRisk(1.0);
    setRr(2.0);
    setError('');
  };

  const handleAdd = () => {
    const cleaned = sym.trim().toUpperCase();
    if (!/^[A-Z]{1,6}$/.test(cleaned)) {
      setError('请输入 1-6 位英文字母代码');
      return;
    }
    if (existingSymbols.includes(cleaned)) {
      setError('该标的已存在');
      return;
    }
    if (typeof risk !== 'number' || risk <= 0 || risk > 10) {
      setError('风险 % 应在 0-10 之间');
      return;
    }
    if (typeof rr !== 'number' || rr <= 0) {
      setError('盈亏比必须 > 0');
      return;
    }
    onAdd({
      symbol: cleaned,
      defaultRiskPercent: risk,
      defaultRR: rr,
      custom: true
    });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="添加自定义标的"
    >
      <div className="space-y-4">
        <label className="block">
          <div className="text-xs text-white/55 mb-1.5">代码</div>
          <input
            value={sym}
            onChange={(e) => setSym(e.target.value)}
            placeholder="例如 IWM"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-3 text-base font-medium uppercase tracking-wider focus:outline-none focus:border-accent/70"
          />
        </label>
        <NumberInput
          label="默认风险"
          hint="0.1 – 5"
          suffix="%"
          min={0.1}
          max={5}
          step={0.5}
          value={risk}
          onChange={setRisk}
          placeholder="1.0"
        />
        <NumberInput
          label="默认盈亏比"
          hint="1 – 5"
          suffix=":1"
          min={1}
          max={5}
          step={0.5}
          value={rr}
          onChange={setRr}
          placeholder="2.0"
        />
        {error && <p className="text-xs text-bad">{error}</p>}
        <button
          type="button"
          onClick={handleAdd}
          className="w-full bg-accent text-white font-semibold py-3 rounded-xl active:opacity-80"
        >
          添加
        </button>
      </div>
    </Modal>
  );
}
