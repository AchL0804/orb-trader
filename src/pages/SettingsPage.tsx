import AccountSection from '../components/settings/AccountSection';
import BayesianPriorSection from '../components/settings/BayesianPriorSection';
import SymbolManagerSection from '../components/settings/SymbolManagerSection';
import DataIOSection from '../components/settings/DataIOSection';
import DecisionThresholdsSection from '../components/settings/DecisionThresholdsSection';

export default function SettingsPage() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">设置</h1>
        <p className="text-white/50 text-sm mt-0.5">
          阈值 · 标的 · 数据备份
        </p>
      </header>
      {/* 基础（默认展开） */}
      <AccountSection />
      <BayesianPriorSection />
      <SymbolManagerSection />
      <DataIOSection />
      {/* 高级（折叠） */}
      <DecisionThresholdsSection />
    </div>
  );
}
