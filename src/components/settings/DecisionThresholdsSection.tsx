// 高级风控阈值：默认折叠，展开后顶部红色警告 + 底部恢复默认
// 对新手友好的"基础 + 高级"两层设计
import { useState } from 'react';
import NumberInput from '../ui/NumberInput';
import { useSettings } from '../../hooks/useSettings';
import { DEFAULT_SETTINGS } from '../../types/settings';

const RESET_KEYS = [
  'slippageTolerancePct',
  'yellowCeilingPct',
  'maxRiskMultiple',
  'cooldownDailyLossPct',
  'monthlyDrawdownAlertPct'
] as const;

export default function DecisionThresholdsSection() {
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [settings, setSettings] = useSettings();

  // 是否任意阈值被修改过（用于在标题旁显示标记）
  const isModified = RESET_KEYS.some(
    (k) => settings[k] !== DEFAULT_SETTINGS[k]
  );

  const onReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setSettings((p) => ({
      ...p,
      slippageTolerancePct: DEFAULT_SETTINGS.slippageTolerancePct,
      yellowCeilingPct: DEFAULT_SETTINGS.yellowCeilingPct,
      maxRiskMultiple: DEFAULT_SETTINGS.maxRiskMultiple,
      cooldownDailyLossPct: DEFAULT_SETTINGS.cooldownDailyLossPct,
      monthlyDrawdownAlertPct: DEFAULT_SETTINGS.monthlyDrawdownAlertPct
    }));
    setConfirmReset(false);
  };

  return (
    <section className="bg-white/[0.04] border border-white/[0.08] rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left px-4 py-3 flex items-center justify-between active:bg-white/[0.03] transition-colors"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-xs uppercase tracking-wider text-white/55">
              高级 · 风控阈值
            </h3>
            {isModified && (
              <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-warn/20 text-warn font-bold">
                已修改
              </span>
            )}
          </div>
          <p className="text-[11px] text-white/40 mt-0.5 leading-snug">
            默认值适合新手，不建议修改
          </p>
        </div>
        <svg
          viewBox="0 0 16 16"
          className={`w-4 h-4 text-white/45 flex-none transition-transform ${
            open ? 'rotate-90' : ''
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 4l4 4-4 4" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/[0.06] pt-3">
          {/* 红色警告 */}
          <div className="bg-bad/[0.08] border border-bad/30 rounded-xl px-3 py-2 text-xs text-bad/95 leading-snug flex gap-2 items-start">
            <svg
              viewBox="0 0 16 16"
              className="w-3.5 h-3.5 mt-0.5 flex-none"
              fill="currentColor"
            >
              <path d="M8 1.5l7 12.5H1L8 1.5z" />
            </svg>
            <span>
              <strong>修改前先做满 50 笔交易并理解参数含义</strong>
              <span className="block text-bad/80 mt-0.5">
                这些参数影响决策颜色与风控警告，调错会放大风险
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="绿/黄分界"
              hint="%"
              suffix="%"
              step={0.1}
              min={0.05}
              max={1}
              value={settings.slippageTolerancePct}
              onChange={(v) =>
                setSettings((p) => ({
                  ...p,
                  slippageTolerancePct:
                    typeof v === 'number' ? v : p.slippageTolerancePct
                }))
              }
            />
            <NumberInput
              label="黄/红分界"
              hint="%"
              suffix="%"
              step={0.1}
              min={0.1}
              max={2}
              value={settings.yellowCeilingPct}
              onChange={(v) =>
                setSettings((p) => ({
                  ...p,
                  yellowCeilingPct:
                    typeof v === 'number' ? v : p.yellowCeilingPct
                }))
              }
            />
          </div>
          <NumberInput
            label="实际风险倍数上限"
            hint="超此即红色"
            suffix="R"
            step={0.5}
            min={1}
            max={5}
            value={settings.maxRiskMultiple}
            onChange={(v) =>
              setSettings((p) => ({
                ...p,
                maxRiskMultiple: typeof v === 'number' ? v : p.maxRiskMultiple
              }))
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="单日亏损冷静"
              hint="账户 %"
              suffix="%"
              step={0.5}
              min={0.5}
              max={10}
              value={settings.cooldownDailyLossPct}
              onChange={(v) =>
                setSettings((p) => ({
                  ...p,
                  cooldownDailyLossPct:
                    typeof v === 'number' ? v : p.cooldownDailyLossPct
                }))
              }
            />
            <NumberInput
              label="月度回撤警告"
              hint="账户 %"
              suffix="%"
              step={1}
              min={2}
              max={50}
              value={settings.monthlyDrawdownAlertPct}
              onChange={(v) =>
                setSettings((p) => ({
                  ...p,
                  monthlyDrawdownAlertPct:
                    typeof v === 'number' ? v : p.monthlyDrawdownAlertPct
                }))
              }
            />
          </div>

          <button
            type="button"
            onClick={onReset}
            disabled={!isModified && !confirmReset}
            className={`w-full py-2 rounded-xl text-sm transition-colors ${
              confirmReset
                ? 'bg-warn text-bg-900 font-semibold'
                : isModified
                  ? 'bg-white/[0.04] border border-white/10 text-white/65 active:bg-white/[0.07]'
                  : 'bg-white/[0.02] border border-white/[0.06] text-white/30 cursor-not-allowed'
            }`}
          >
            {confirmReset
              ? '再点确认 — 恢复 5 个参数为默认'
              : isModified
                ? '恢复默认值'
                : '已是默认值'}
          </button>
        </div>
      )}
    </section>
  );
}
