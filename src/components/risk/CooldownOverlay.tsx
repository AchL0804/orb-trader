// 单日亏损 ≥ 阈值 → 强制冷静模式：全屏遮罩
// 用户可临时关闭（dismissed），但只要 todayPnl 还在阈值以下，下次刷新会再来
import { useEffect, useState } from 'react';

interface Props {
  todayPnl: number;       // 当日 P&L（负数）
  thresholdUsd: number;   // 触发阈值（负数，例如 -120）
  accountUsd: number;
}

export default function CooldownOverlay({ todayPnl, thresholdUsd, accountUsd }: Props) {
  const triggered = todayPnl <= thresholdUsd;
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (!triggered) setDismissed(false);
  }, [triggered]);

  if (!triggered || dismissed) return null;

  const lossPct = accountUsd > 0 ? (Math.abs(todayPnl) / accountUsd) * 100 : 0;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-md flex items-center justify-center px-6 safe-top safe-bottom">
      <div className="bg-bg-800/95 border border-bad/45 rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl">
        <div className="text-bad text-3xl font-bold mb-3">强制冷静</div>
        <div className="text-sm text-white/80 mb-1">
          今日累计亏损
        </div>
        <div className="text-bad text-3xl font-bold num mb-1">
          ${Math.abs(todayPnl).toFixed(2)}
        </div>
        <div className="text-xs text-white/55 mb-5">
          约账户 {lossPct.toFixed(2)}% · 已超 {Math.abs((thresholdUsd / accountUsd) * 100).toFixed(0)}% 阈值
        </div>
        <p className="text-xs text-white/65 mb-5 leading-relaxed">
          建议立即停止交易、关闭软件、休息至明日。<br />
          继续交易会显著增加 revenge trade 风险。
        </p>
        <button
          onClick={() => setDismissed(true)}
          className="w-full py-3 bg-white/10 active:bg-white/15 rounded-xl text-sm font-medium"
        >
          理解风险，临时关闭
        </button>
      </div>
    </div>
  );
}
