// 顶部胶囊式标的快速切换 + "+ 自定义"
import type { SymbolPreset } from '../../types/symbol';

interface Props {
  symbols: SymbolPreset[];
  value: string;
  onChange: (sym: string) => void;
  onAddCustom: () => void;
}

export default function SymbolPicker({ symbols, value, onChange, onAddCustom }: Props) {
  return (
    <div className="-mx-4 px-4 overflow-x-auto scrollbar-hidden">
      <div className="flex gap-2 min-w-max pb-1">
        {symbols.map((s) => {
          const active = s.symbol === value;
          return (
            <button
              key={s.symbol}
              type="button"
              onClick={() => onChange(s.symbol)}
              aria-pressed={active}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-accent text-white shadow-[0_2px_10px_rgba(37,99,235,0.45)]'
                  : 'bg-white/[0.06] text-white/75 active:bg-white/10'
              }`}
            >
              {s.symbol}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onAddCustom}
          className="px-4 py-2 rounded-full text-sm bg-white/[0.03] border border-dashed border-white/20 text-white/50 active:bg-white/[0.07]"
        >
          + 自定义
        </button>
      </div>
    </div>
  );
}
