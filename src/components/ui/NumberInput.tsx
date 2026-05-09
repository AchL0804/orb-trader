// 数字输入：内部维护字符串状态，避免 React 受控组件在用户输入小数点时打架
// 当传入 step 时会显示 − / + 步进按钮（适合 0.5 步长这种手机输入麻烦的情况）
// 当传入 min/max 时，blur 后做软 clamp
import { ReactNode, useEffect, useRef, useState } from 'react';

type NumValue = number | '';

interface NumberInputProps {
  label?: ReactNode;
  hint?: ReactNode;
  value: NumValue;
  onChange: (v: NumValue) => void;
  prefix?: ReactNode;
  suffix?: ReactNode;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  status?: 'normal' | 'ok' | 'warn' | 'bad';
  size?: 'md' | 'lg';
}

const STATUS_RING: Record<NonNullable<NumberInputProps['status']>, string> = {
  normal: 'border-white/10 focus-within:border-accent/70',
  ok: 'border-ok/60',
  warn: 'border-warn/60',
  bad: 'border-bad/60'
};

/** 简单浮点保护：保留两位小数 */
function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min?: number, max?: number) {
  let r = n;
  if (typeof min === 'number') r = Math.max(r, min);
  if (typeof max === 'number') r = Math.min(r, max);
  return r;
}

export default function NumberInput({
  label,
  hint,
  value,
  onChange,
  prefix,
  suffix,
  placeholder,
  min,
  max,
  step,
  disabled,
  status = 'normal',
  size = 'md'
}: NumberInputProps) {
  const [text, setText] = useState<string>(value === '' ? '' : String(value));
  const lastEmittedRef = useRef<NumValue>(value);

  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    setText(value === '' ? '' : String(value));
    lastEmittedRef.current = value;
  }, [value]);

  const emit = (v: NumValue) => {
    lastEmittedRef.current = v;
    onChange(v);
  };

  const onInput = (raw: string) => {
    setText(raw);
    if (raw === '' || raw === '-' || raw === '.' || raw === '-.') {
      emit('');
      return;
    }
    if (/^-?\d*\.?\d*$/.test(raw)) {
      const n = Number(raw);
      if (!Number.isNaN(n)) emit(n);
    }
  };

  const handleBlur = () => {
    if (text === '' || text === '-' || text === '.' || text === '-.') {
      setText('');
      return;
    }
    const n = Number(text);
    if (Number.isNaN(n)) return;
    const clamped = clamp(n, min, max);
    if (clamped !== n) {
      // 超出范围软 clamp 到边界
      const final = round2(clamped);
      setText(String(final));
      emit(final);
    } else {
      // 规整 "1." → "1"
      setText(String(n));
    }
  };

  const bump = (delta: number) => {
    const cur = typeof value === 'number' ? value : typeof min === 'number' ? min : 0;
    const next = round2(clamp(cur + delta, min, max));
    setText(String(next));
    emit(next);
  };

  const padY = size === 'lg' ? 'py-3.5' : 'py-3';
  const fontSize = size === 'lg' ? 'text-xl' : 'text-base';

  const stepUpDisabled =
    typeof max === 'number' && typeof value === 'number' && value >= max;
  const stepDownDisabled =
    typeof min === 'number' && typeof value === 'number' && value <= min;

  return (
    <label className="block">
      {(label || hint) && (
        <div className="text-xs text-white/55 mb-1.5 flex items-center justify-between gap-2">
          <span>{label}</span>
          {hint && <span className="text-white/40">{hint}</span>}
        </div>
      )}
      <div
        className={`flex items-stretch bg-white/[0.05] border ${STATUS_RING[status]} rounded-xl transition-colors overflow-hidden`}
      >
        {prefix && (
          <span className="flex items-center pl-3 text-white/45 text-sm select-none">
            {prefix}
          </span>
        )}
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onChange={(e) => onInput(e.target.value)}
          onBlur={handleBlur}
          className={`flex-1 min-w-0 bg-transparent ${padY} px-3 ${fontSize} font-medium num text-white placeholder:text-white/25 focus:outline-none disabled:opacity-50`}
        />
        {suffix && (
          <span className="flex items-center pr-1 text-white/55 text-sm select-none">
            {suffix}
          </span>
        )}
        {typeof step === 'number' && (
          <div className="flex border-l border-white/[0.06]">
            <button
              type="button"
              tabIndex={-1}
              disabled={disabled || stepDownDisabled}
              onClick={() => bump(-step)}
              aria-label="减少"
              className="w-10 text-white/65 active:bg-white/10 active:text-white disabled:opacity-30 text-lg leading-none"
            >
              −
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={disabled || stepUpDisabled}
              onClick={() => bump(step)}
              aria-label="增加"
              className="w-10 text-white/65 active:bg-white/10 active:text-white disabled:opacity-30 text-lg leading-none border-l border-white/[0.06]"
            >
              +
            </button>
          </div>
        )}
      </div>
    </label>
  );
}
