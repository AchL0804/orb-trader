// 标的管理：每行 3 个图标按钮（默认 / 编辑 / 删除）
// + 添加自定义 + 恢复缺失预设；至少保留 1 个标的
import { useState } from 'react';
import SectionCard from './SectionCard';
import { useSettings } from '../../hooks/useSettings';
import { useSymbolInputs, useSymbols } from '../../hooks/useSymbols';
import { DEFAULT_SYMBOLS, type SymbolPreset } from '../../types/symbol';
import AddSymbolModal from '../calculator/AddSymbolModal';
import EditSymbolModal from './EditSymbolModal';

export default function SymbolManagerSection() {
  const [settings, setSettings] = useSettings();
  const { symbols, addSymbol, removeSymbol, setSymbols } = useSymbols();
  const [, setInputsMap] = useSymbolInputs();
  const [editing, setEditing] = useState<SymbolPreset | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const missingPresets = DEFAULT_SYMBOLS.filter(
    (d) => !symbols.find((s) => s.symbol === d.symbol)
  );

  const handleSetDefault = (sym: string) => {
    setSettings((p) => ({ ...p, lastSymbol: sym }));
  };

  const handleDelete = (sym: string) => {
    if (symbols.length <= 1) return;
    if (confirmDelete !== sym) {
      setConfirmDelete(sym);
      window.setTimeout(() => setConfirmDelete(null), 3500);
      return;
    }
    const remaining = symbols.filter((s) => s.symbol !== sym);
    removeSymbol(sym);
    setInputsMap((prev) => {
      if (!prev[sym]) return prev;
      const { [sym]: _removed, ...rest } = prev;
      return rest;
    });
    if (settings.lastSymbol === sym && remaining.length > 0) {
      setSettings((p) => ({ ...p, lastSymbol: remaining[0].symbol }));
    }
    setConfirmDelete(null);
  };

  const handleRestore = () => {
    setSymbols((prev) => {
      const existing = new Set(prev.map((s) => s.symbol));
      const additions = DEFAULT_SYMBOLS.filter((d) => !existing.has(d.symbol));
      return [...prev, ...additions];
    });
  };

  return (
    <SectionCard
      title="标的"
      description="任意标的均可编辑或删除；至少保留 1 个"
    >
      <ul className="space-y-1.5">
        {symbols.map((s) => {
          const isDefault = settings.lastSymbol === s.symbol;
          const isLast = symbols.length === 1;
          const isConfirming = confirmDelete === s.symbol;
          return (
            <li
              key={s.symbol}
              className={`rounded-xl border px-3 py-2 flex items-center gap-2 transition-colors ${
                isDefault
                  ? 'bg-accent/[0.08] border-accent/35'
                  : 'bg-white/[0.03] border-white/[0.06]'
              }`}
            >
              <span className="font-semibold w-12 text-sm tracking-tight">
                {s.symbol}
              </span>
              <span className="text-[11px] text-white/55 flex-1 truncate num">
                {s.name ? `${s.name} · ` : ''}
                {s.defaultRiskPercent}% / {s.defaultRR}:1
              </span>
              <IconBtn
                onClick={() => handleSetDefault(s.symbol)}
                title={isDefault ? '当前默认' : '设为默认'}
                active={isDefault}
              >
                <StarIcon filled={isDefault} />
              </IconBtn>
              <IconBtn onClick={() => setEditing(s)} title="编辑">
                <PencilIcon />
              </IconBtn>
              <IconBtn
                onClick={() => handleDelete(s.symbol)}
                disabled={isLast}
                title={isLast ? '至少保留 1 个' : '删除'}
                emphasize={isConfirming}
                danger
              >
                {isConfirming ? (
                  <span className="text-[10px] font-bold leading-none">
                    确认
                  </span>
                ) : (
                  <TrashIcon />
                )}
              </IconBtn>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => setAddOpen(true)}
        className="w-full px-3 py-2.5 rounded-xl border border-dashed border-white/20 text-sm text-white/55 active:bg-white/[0.04]"
      >
        + 添加自定义标的
      </button>

      {missingPresets.length > 0 && (
        <button
          type="button"
          onClick={handleRestore}
          className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-white/65 active:bg-white/[0.06] flex items-center justify-center gap-1.5"
        >
          <svg
            viewBox="0 0 16 16"
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 7a6 6 0 0 1 11-3M14 4v3h-3M14 9a6 6 0 0 1-11 3M2 12V9h3" />
          </svg>
          恢复 {missingPresets.length} 个缺失预设
        </button>
      )}

      <AddSymbolModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        existingSymbols={symbols.map((s) => s.symbol)}
        onAdd={(p) => addSymbol(p)}
      />
      <EditSymbolModal
        open={editing != null}
        onClose={() => setEditing(null)}
        symbol={editing}
      />
    </SectionCard>
  );
}

function IconBtn({
  onClick,
  title,
  children,
  active,
  danger,
  disabled,
  emphasize
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  emphasize?: boolean;
}) {
  let cls =
    'w-9 h-8 rounded-lg flex items-center justify-center transition-colors flex-none';
  if (disabled) cls += ' opacity-25 cursor-not-allowed text-white/40';
  else if (emphasize) cls += ' bg-bad text-white';
  else if (active) cls += ' bg-accent/20 text-accent';
  else if (danger) cls += ' text-bad/75 active:bg-bad/15';
  else cls += ' text-white/55 active:bg-white/10';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      className={cls}
    >
      {children}
    </button>
  );
}

function StarIcon({ filled }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-4 h-4"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
    >
      <path d="M8 1.5l1.9 4.4 4.6.4-3.5 3.3.9 4.7L8 12.1 3.6 14.3l.9-4.7L1 6.3l4.6-.4L8 1.5z" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 14l3-1 8.5-8.5-2-2L3 11l-1 3z" />
      <path d="M11.5 2.5l2 2" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 4h10M6 4V2.5h4V4M5 4v9.5h6V4M7 7v4M9 7v4" />
    </svg>
  );
}
