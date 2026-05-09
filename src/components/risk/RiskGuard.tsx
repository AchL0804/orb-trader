// 全局风控守卫：聚合 trades + settings，按规则触发 banner / alert / overlay
// 休市日不进入冷静模式（无法交易）
import { useMemo } from 'react';
import { useTrades } from '../../hooks/useTrades';
import { useSettings } from '../../hooks/useSettings';
import { useClock } from '../../hooks/useClock';
import {
  lossStreak as calcStreak,
  monthlyDrawdownPct,
  todayPnl as calcTodayPnl
} from '../../lib/stats';
import { isMarketOpen } from '../../lib/marketCalendar';
import MonthlyDrawdownBanner from './MonthlyDrawdownBanner';
import LossStreakAlert from './LossStreakAlert';
import CooldownOverlay from './CooldownOverlay';

const LOSS_STREAK_THRESHOLD = 3;

export default function RiskGuard() {
  const { trades } = useTrades();
  const [settings] = useSettings();
  // 用 useClock 让 fake-date dev helper 也能影响这里
  const now = useClock(60_000);
  const market = isMarketOpen(now);
  const todayIsClosed = market.today.type === 'closed';

  const metrics = useMemo(() => {
    return {
      streak: calcStreak(trades),
      today: calcTodayPnl(trades, now),
      monthly: monthlyDrawdownPct(trades, settings.accountUsd, now)
    };
  }, [trades, settings.accountUsd, now]);

  const dailyLossThresholdUsd =
    -settings.accountUsd * (settings.cooldownDailyLossPct / 100);

  return (
    <>
      <MonthlyDrawdownBanner
        drawdownPct={metrics.monthly.drawdownPct}
        threshold={settings.monthlyDrawdownAlertPct}
      />
      <LossStreakAlert streak={metrics.streak} threshold={LOSS_STREAK_THRESHOLD} />
      {!todayIsClosed && (
        <CooldownOverlay
          todayPnl={metrics.today}
          thresholdUsd={dailyLossThresholdUsd}
          accountUsd={settings.accountUsd}
        />
      )}
    </>
  );
}
