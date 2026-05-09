// 数据导出 / 导入 / 清空
// iOS Safari 注意：localStorage 在某些情况下会被清除（容量、清浏览器数据、长时间未访问）
// 鼓励用户定期导出 JSON 备份
import { useRef, useState } from 'react';
import SectionCard from './SectionCard';
import { useSettings } from '../../hooks/useSettings';
import {
  applyImportBundle,
  buildExportBundle,
  downloadBlob,
  todayStamp,
  tradesToCsv
} from '../../lib/exportImport';
import { clearAllStorage } from '../../lib/storage';
import { useTrades } from '../../hooks/useTrades';

export default function DataIOSection() {
  const [settings, setSettings] = useSettings();
  const { trades } = useTrades();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const flash = (tone: 'ok' | 'bad', text: string) => {
    setMsg({ tone, text });
    window.setTimeout(() => setMsg(null), 2800);
  };

  const exportJson = () => {
    const bundle = buildExportBundle();
    downloadBlob(
      JSON.stringify(bundle, null, 2),
      `orb-trader-${todayStamp()}.json`,
      'application/json'
    );
    setSettings((p) => ({ ...p, lastBackupAt: new Date().toISOString() }));
    flash('ok', `已导出 ${bundle.trades.length} 笔交易`);
  };

  const exportCsv = () => {
    const csv = tradesToCsv(trades);
    downloadBlob(csv, `orb-trades-${todayStamp()}.csv`, 'text/csv');
    flash('ok', `已导出 ${trades.length} 笔交易（CSV）`);
  };

  const onFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const json = JSON.parse(text);
      const result = applyImportBundle(json);
      flash(result.ok ? 'ok' : 'bad', result.ok
        ? `已导入 ${result.imported?.trades ?? 0} 笔交易`
        : `导入失败：${result.message}`);
    } catch (err) {
      flash('bad', '导入失败：JSON 解析错误');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    clearAllStorage();
    setConfirmClear(false);
    flash('ok', '已清空所有数据，刷新后恢复出厂');
  };

  const lastBackup = settings.lastBackupAt
    ? new Date(settings.lastBackupAt)
    : null;
  const daysAgo = lastBackup
    ? Math.floor((Date.now() - lastBackup.getTime()) / 86400000)
    : -1;
  const backupHint = (() => {
    if (lastBackup == null) {
      return trades.length > 0 ? '尚未备份过 — 建议立即导出 JSON' : '';
    }
    if (daysAgo === 0) return '今天已备份';
    return `上次备份 ${daysAgo} 天前${daysAgo > 7 ? '（建议重新导出）' : ''}`;
  })();

  return (
    <SectionCard
      title="数据"
      description="iOS Safari 的 localStorage 在容量紧张或长时间未访问时可能被清除，建议每周导出 JSON 备份"
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={exportJson}
          className="py-2.5 rounded-xl bg-accent text-white text-sm font-medium active:opacity-85"
        >
          导出 JSON
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-sm font-medium active:bg-white/[0.08]"
        >
          导入 JSON
        </button>
      </div>
      <button
        type="button"
        onClick={exportCsv}
        disabled={trades.length === 0}
        className="w-full py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white/65 active:bg-white/[0.07] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        导出 CSV（仅交易记录）
      </button>

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        onChange={onFileChosen}
        className="hidden"
      />

      {backupHint && (
        <p
          className={`text-[11px] num ${
            daysAgo === -1 || daysAgo > 7 ? 'text-warn' : 'text-white/45'
          }`}
        >
          {backupHint}
        </p>
      )}

      {msg && (
        <p
          className={`text-xs ${
            msg.tone === 'ok' ? 'text-ok' : 'text-bad'
          } animate-toastPop`}
        >
          {msg.text}
        </p>
      )}

      <div className="border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={onClearAll}
          className={`w-full py-2.5 rounded-xl text-sm font-medium transition-colors ${
            confirmClear
              ? 'bg-bad text-white'
              : 'bg-white/[0.04] border border-bad/30 text-bad active:bg-bad/10'
          }`}
        >
          {confirmClear ? '再点确认 — 这会删除全部数据' : '清空所有数据'}
        </button>
      </div>
    </SectionCard>
  );
}
