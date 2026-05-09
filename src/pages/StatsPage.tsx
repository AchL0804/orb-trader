import OverviewCard from '../components/stats/OverviewCard';
import DetailMetricsCard from '../components/stats/DetailMetricsCard';
import MonthlyPnLChart from '../components/stats/MonthlyPnLChart';
import BySymbolTable from '../components/stats/BySymbolTable';
import BayesianPanel from '../components/stats/BayesianPanel';
import KellyPanel from '../components/stats/KellyPanel';
import { useTrades } from '../hooks/useTrades';

export default function StatsPage() {
  const { trades } = useTrades();

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">统计</h1>
        <p className="text-white/50 text-sm mt-0.5">
          胜率 · 盈亏 · Bayesian / Kelly
        </p>
      </header>

      {trades.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-white/55 text-base mb-2">还没有交易记录</div>
          <p className="text-xs text-white/35 max-w-xs mx-auto leading-relaxed">
            先在「计算器」保存几笔交易，然后到「日记」补录实际成交价
          </p>
        </div>
      ) : (
        <>
          <OverviewCard />
          <DetailMetricsCard />
          <MonthlyPnLChart />
          <BySymbolTable />
          <BayesianPanel />
          <KellyPanel />
        </>
      )}
    </div>
  );
}
