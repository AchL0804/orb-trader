// 交易编辑器
// - 计划字段只读
// - 实际字段可改；选中"放弃"时全部 disabled + 清空 + pnl=0
// - 入场/出场价旁显示 计划值 + 滑点（颜色按"对自己有利/不利"）
// - 删除二次确认
// - 未完成时顶部显示 tagline + 保存按钮带必填校验
// - 保存成功后 1.5s 显示"✓ 已完成"toast 然后关闭
import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import NumberInput from '../ui/NumberInput';
import { useTrades } from '../../hooks/useTrades';
import { computePnl } from '../../lib/tradeFromPlan';
import { fmtPrice, fmtSignedUsd, fmtUsd } from '../../lib/format';
import type { ExitReason, Trade } from '../../types/trade';

const REASONS: { key: ExitReason; label: string }[] = [
  { key: 'take_profit', label: '止盈' },
  { key: 'stop_loss', label: '止损' },
  { key: 'manual', label: '手动' },
  { key: 'eod', label: '收盘' },
  { key: 'abandoned', label: '放弃' }
];

interface Props {
  trade: Trade | null;
  onClose: () => void;
}

export default function TradeEditorModal({ trade, onClose }: Props) {
  const { updateTrade, removeTrade } = useTrades();

  const [actualEntry, setActualEntry] = useState<number | ''>('');
  const [actualExit, setActualExit] = useState<number | ''>('');
  const [actualShares, setActualShares] = useState<number | ''>('');
  const [exitReason, setExitReason] = useState<ExitReason | undefined>();
  const [emotionNote, setEmotionNote] = useState('');
  const [marketNote, setMarketNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  useEffect(() => {
    if (!trade) return;
    setActualEntry(trade.actualEntry ?? '');
    setActualExit(trade.actualExit ?? '');
    setActualShares(trade.actualShares ?? trade.plannedShares);
    setExitReason(trade.exitReason);
    setEmotionNote(trade.emotionNote ?? '');
    setMarketNote(trade.marketNote ?? '');
    setConfirmDelete(false);
    setShowSavedToast(false);
  }, [trade?.id]);

  // 切换到 'abandoned' 时清空数字字段
  useEffect(() => {
    if (exitReason === 'abandoned') {
      setActualEntry('');
      setActualExit('');
      setActualShares('');
    }
  }, [exitReason]);

  if (!trade) return null;

  const isAbandoned = exitReason === 'abandoned';
  const isPending = !trade.exitReason || trade.exitReason === 'none';

  const computedPnl = isAbandoned
    ? 0
    : computePnl({
        direction: trade.direction,
        actualEntry: typeof actualEntry === 'number' ? actualEntry : undefined,
        actualExit: typeof actualExit === 'number' ? actualExit : undefined,
        actualShares:
          typeof actualShares === 'number' ? actualShares : undefined
      });

  const pnlColor =
    computedPnl == null
      ? 'text-white/30'
      : computedPnl > 0
        ? 'text-ok'
        : computedPnl < 0
          ? 'text-bad'
          : 'text-white/65';

  // —— 必填校验 ——
  const missing: string[] = [];
  if (!isAbandoned) {
    if (typeof actualEntry !== 'number') missing.push('实际入场价');
    if (typeof actualExit !== 'number') missing.push('实际出场价');
    if (!exitReason) missing.push('出场原因');
  }
  const canSave = missing.length === 0;

  const onSave = () => {
    if (!canSave) return;
    if (isAbandoned) {
      updateTrade(trade.id, {
        exitReason: 'abandoned',
        pnl: 0,
        actualEntry: undefined,
        actualExit: undefined,
        actualShares: undefined,
        emotionNote: emotionNote.trim() || undefined,
        marketNote: marketNote.trim() || undefined
      });
    } else {
      updateTrade(trade.id, {
        actualEntry: typeof actualEntry === 'number' ? actualEntry : undefined,
        actualExit: typeof actualExit === 'number' ? actualExit : undefined,
        actualShares:
          typeof actualShares === 'number' ? actualShares : undefined,
        exitReason: exitReason ?? undefined,
        pnl: computedPnl ?? undefined,
        emotionNote: emotionNote.trim() || undefined,
        marketNote: marketNote.trim() || undefined
      });
    }
    setShowSavedToast(true);
    window.setTimeout(() => {
      setShowSavedToast(false);
      onClose();
    }, 1500);
  };

  const onDeleteClick = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 3500);
      return;
    }
    removeTrade(trade.id);
    onClose();
  };

  const entryHint = renderEntryHint(trade, actualEntry);
  const exitHint = renderExitHint(trade, actualExit, exitReason);

  const titleNode = (
    <div className="flex items-center gap-2 min-w-0">
      <span className="font-semibold">{trade.symbol}</span>
      <span
        className={
          trade.direction === 'long' ? 'text-ok text-sm' : 'text-bad text-sm'
        }
      >
        {trade.direction === 'long' ? '↑ 做多' : '↓ 做空'}
      </span>
      <span className="text-xs text-white/45 font-normal num">{trade.date}</span>
    </div>
  );

  const emotionPlaceholder = isAbandoned
    ? '放弃原因（如：决策卡红色、市价偏离过大、触及单日亏损上限）'
    : '心理状态：紧张？冷静？犹豫？后悔？…';

  return (
    <Modal open onClose={onClose} title={titleNode}>
      <div className="space-y-4">
        {/* 顶部标语：仅未完成时显示 */}
        {isPending && (
          <div className="bg-accent/[0.10] border border-accent/30 rounded-xl px-3 py-2.5 -mt-1">
            <p className="text-sm text-accent font-medium leading-snug">
              填写实际成交价，让这笔交易真正完成
            </p>
            <p className="text-[11px] text-accent/75 mt-0.5">
              至少填入入场价、出场价、出场原因
            </p>
          </div>
        )}

        {/* 计划（只读） */}
        <section>
          <h3 className="text-[10px] text-white/55 uppercase tracking-wider mb-2">
            计划
          </h3>
          <div className="grid grid-cols-3 gap-x-3 gap-y-2 text-xs bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
            <ReadStat label="入场" value={fmtPrice(trade.plannedEntry)} />
            <ReadStat label="止损" value={fmtPrice(trade.plannedStop)} tone="bad" />
            <ReadStat label="止盈" value={fmtPrice(trade.plannedTarget)} tone="ok" />
            <ReadStat label="股数" value={`${trade.plannedShares}`} />
            <ReadStat
              label="风险"
              value={fmtUsd(trade.plannedRisk)}
              className="col-span-2"
            />
          </div>
        </section>

        {/* 实际（可编辑） */}
        <section>
          <h3 className="text-[10px] text-white/55 uppercase tracking-wider mb-2">
            实际
          </h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <NumberInput
                  label="入场价"
                  prefix="$"
                  step={0.01}
                  value={actualEntry}
                  onChange={setActualEntry}
                  disabled={isAbandoned}
                  placeholder={`计划 ${trade.plannedEntry.toFixed(2)}`}
                />
                <p className="text-[10px] text-white/45 mt-1 px-0.5 num leading-tight">
                  {entryHint}
                </p>
              </div>
              <div>
                <NumberInput
                  label="出场价"
                  prefix="$"
                  step={0.01}
                  value={actualExit}
                  onChange={setActualExit}
                  disabled={isAbandoned}
                  placeholder="富途实际成交"
                />
                <p className="text-[10px] text-white/45 mt-1 px-0.5 num leading-tight min-h-[14px]">
                  {exitHint}
                </p>
              </div>
            </div>
            <NumberInput
              label="实际股数"
              value={actualShares}
              onChange={setActualShares}
              disabled={isAbandoned}
            />

            <div>
              <div className="text-xs text-white/55 mb-1.5">如何离场？</div>
              <div className="grid grid-cols-5 gap-1.5">
                {REASONS.map((r) => {
                  const active = exitReason === r.key;
                  const isAbandonBtn = r.key === 'abandoned';
                  let cls: string;
                  if (active && isAbandonBtn) {
                    cls = 'bg-white/15 text-white border border-white/30 font-semibold';
                  } else if (active) {
                    cls = 'bg-accent text-white font-semibold';
                  } else {
                    cls = 'bg-white/[0.05] text-white/65 active:bg-white/10';
                  }
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() =>
                        setExitReason((prev) =>
                          prev === r.key ? undefined : r.key
                        )
                      }
                      className={`py-2 rounded-lg text-xs transition-colors ${cls}`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/[0.04] rounded-xl px-3 py-2.5 flex items-center justify-between">
              <span className="text-xs text-white/55">
                {isAbandoned ? '盈亏（放弃，记 0）' : '盈亏（自动计算）'}
              </span>
              <span className={`text-lg font-semibold num ${pnlColor}`}>
                {computedPnl == null ? '—' : fmtSignedUsd(computedPnl)}
              </span>
            </div>
          </div>
        </section>

        {/* 备注 */}
        <section>
          <h3 className="text-[10px] text-white/55 uppercase tracking-wider mb-2">
            备注
          </h3>
          <div className="space-y-2">
            <textarea
              value={emotionNote}
              onChange={(e) => setEmotionNote(e.target.value)}
              placeholder={emotionPlaceholder}
              rows={2}
              className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent/70 resize-none"
            />
            <textarea
              value={marketNote}
              onChange={(e) => setMarketNote(e.target.value)}
              placeholder="市场观察：成交量、SPY 联动、新闻……"
              rows={2}
              className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent/70 resize-none"
            />
          </div>
        </section>

        {/* 校验提示 + 操作 */}
        {!canSave && missing.length > 0 && (
          <p className="text-xs text-warn text-center -mb-2">
            请填{missing.join('、')}
          </p>
        )}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onDeleteClick}
            className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
              confirmDelete
                ? 'bg-bad text-white'
                : 'bg-white/[0.04] border border-white/10 text-bad active:bg-bad/10'
            }`}
          >
            {confirmDelete ? '再点确认删除' : '删除'}
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave}
            className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
              canSave
                ? 'bg-accent text-white active:opacity-85'
                : 'bg-white/[0.05] text-white/35 cursor-not-allowed'
            }`}
          >
            保存
          </button>
        </div>
      </div>

      {/* 成功 toast：覆盖 modal 中央 1.5s */}
      {showSavedToast && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none px-6">
          <div className="bg-ok text-white px-5 py-3 rounded-2xl flex items-center gap-2 shadow-2xl animate-toastPop">
            <svg
              viewBox="0 0 16 16"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 8.5l3 3 7-7" />
            </svg>
            <span className="font-semibold">已完成</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ReadStat({
  label,
  value,
  tone = 'normal',
  className = ''
}: {
  label: string;
  value: string;
  tone?: 'normal' | 'ok' | 'bad';
  className?: string;
}) {
  const valColor =
    tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-bad' : 'text-white';
  return (
    <div className={className}>
      <div className="text-[10px] text-white/45 uppercase tracking-wider">
        {label}
      </div>
      <div className={`num font-medium ${valColor}`}>{value}</div>
    </div>
  );
}

// —— 滑点辅助 ——
function renderEntryHint(trade: Trade, actualEntry: number | ''): React.ReactNode {
  const planned = trade.plannedEntry;
  if (typeof actualEntry !== 'number') {
    return <>计划 ${planned.toFixed(2)}</>;
  }
  const diff = actualEntry - planned;
  if (Math.abs(diff) < 0.005) {
    return <>计划 ${planned.toFixed(2)} · 无滑点</>;
  }
  const isAdverse = trade.direction === 'long' ? diff > 0 : diff < 0;
  const sign = diff >= 0 ? '+' : '−';
  const colorClass = isAdverse ? 'text-warn' : 'text-ok';
  return (
    <>
      计划 ${planned.toFixed(2)} ·{' '}
      <span className={colorClass}>
        滑点 {sign}${Math.abs(diff).toFixed(2)}
      </span>
    </>
  );
}

function renderExitHint(
  trade: Trade,
  actualExit: number | '',
  reason: ExitReason | undefined
): React.ReactNode {
  if (reason !== 'take_profit' && reason !== 'stop_loss') return null;
  const ref = reason === 'take_profit' ? trade.plannedTarget : trade.plannedStop;
  const refLabel = reason === 'take_profit' ? '止盈' : '止损';
  const diffLabel = reason === 'take_profit' ? '与目标' : '与止损';

  if (typeof actualExit !== 'number') {
    return (
      <>
        {refLabel} ${ref.toFixed(2)}
      </>
    );
  }
  const diff = actualExit - ref;
  if (Math.abs(diff) < 0.005) {
    return (
      <>
        {refLabel} ${ref.toFixed(2)} · 完美命中
      </>
    );
  }
  const isBetter = trade.direction === 'long' ? diff > 0 : diff < 0;
  const sign = diff >= 0 ? '+' : '−';
  const colorClass = isBetter ? 'text-ok' : 'text-warn';
  return (
    <>
      {refLabel} ${ref.toFixed(2)} ·{' '}
      <span className={colorClass}>
        {diffLabel} {sign}${Math.abs(diff).toFixed(2)}
      </span>
    </>
  );
}
