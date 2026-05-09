import JournalList from '../components/journal/JournalList';

export default function JournalPage() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">交易日记</h1>
        <p className="text-white/50 text-sm mt-0.5">计划 · 执行 · 复盘</p>
      </header>
      <JournalList />
    </div>
  );
}
