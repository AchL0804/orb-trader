import { useState } from 'react';
import TabBar, { TabKey } from './components/layout/TabBar';
import CalculatorPage from './pages/CalculatorPage';
import JournalPage from './pages/JournalPage';
import StatsPage from './pages/StatsPage';
import SettingsPage from './pages/SettingsPage';
import RiskGuard from './components/risk/RiskGuard';
import DataLossBanner from './components/DataLossBanner';

export default function App() {
  const [tab, setTab] = useState<TabKey>('calculator');

  return (
    <div className="min-h-screen flex flex-col safe-top">
      <DataLossBanner />
      <RiskGuard />
      <main className="flex-1 overflow-y-auto pb-24 max-w-screen-sm mx-auto w-full">
        {tab === 'calculator' && <CalculatorPage />}
        {tab === 'journal' && <JournalPage />}
        {tab === 'stats' && <StatsPage />}
        {tab === 'settings' && <SettingsPage />}
      </main>
      <TabBar value={tab} onChange={setTab} />
    </div>
  );
}
