// JSON / CSV 导入导出
import type { Trade } from '../types/trade';
import type { AppSettings } from '../types/settings';
import type { SymbolPreset } from '../types/symbol';
import type { SymbolFormState } from '../hooks/useSymbols';
import {
  loadStorage,
  saveStorage,
  STORAGE_KEYS,
  STORAGE_VERSION
} from './storage';

export interface ExportBundle {
  version: number; // STORAGE_VERSION at export time
  exportedAt: string; // ISO datetime
  app: 'orb-trader';
  trades: Trade[];
  settings: Partial<AppSettings>;
  symbols: SymbolPreset[];
  symbolInputs: Record<string, SymbolFormState>;
}

export function buildExportBundle(): ExportBundle {
  return {
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'orb-trader',
    trades: loadStorage<Trade[]>(STORAGE_KEYS.trades, []),
    settings: loadStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
    symbols: loadStorage<SymbolPreset[]>(STORAGE_KEYS.symbols, []),
    symbolInputs: loadStorage<Record<string, SymbolFormState>>(
      STORAGE_KEYS.symbolInputs,
      {}
    )
  };
}

export interface ImportResult {
  ok: boolean;
  message: string;
  imported?: { trades: number; symbols: number };
}

export function applyImportBundle(raw: unknown): ImportResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, message: '不是有效的 JSON 对象' };
  }
  const b = raw as Partial<ExportBundle>;
  if (b.app !== 'orb-trader') {
    return { ok: false, message: '不是 ORB Trader 的备份文件' };
  }
  if (b.version !== STORAGE_VERSION) {
    return {
      ok: false,
      message: `版本不匹配（备份 v${b.version}，当前 v${STORAGE_VERSION}）`
    };
  }
  if (!Array.isArray(b.trades)) {
    return { ok: false, message: '备份缺少 trades' };
  }

  // 写入（覆盖式）
  saveStorage(STORAGE_KEYS.trades, b.trades);
  if (b.settings) saveStorage(STORAGE_KEYS.settings, b.settings);
  if (Array.isArray(b.symbols)) saveStorage(STORAGE_KEYS.symbols, b.symbols);
  if (b.symbolInputs && typeof b.symbolInputs === 'object') {
    saveStorage(STORAGE_KEYS.symbolInputs, b.symbolInputs);
  }

  return {
    ok: true,
    message: '已导入',
    imported: {
      trades: b.trades.length,
      symbols: Array.isArray(b.symbols) ? b.symbols.length : 0
    }
  };
}

// —— CSV ——
const CSV_COLUMNS: (keyof Trade)[] = [
  'id',
  'date',
  'symbol',
  'direction',
  'orHigh',
  'orLow',
  'breakoutPrice',
  'plannedEntry',
  'plannedStop',
  'plannedTarget',
  'plannedShares',
  'plannedRisk',
  'actualEntry',
  'actualExit',
  'actualShares',
  'exitReason',
  'pnl',
  'emotionNote',
  'marketNote',
  'createdAt',
  'updatedAt'
];

function csvEscape(v: unknown): string {
  if (v == null) return '';
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function tradesToCsv(trades: Trade[]): string {
  const headers = CSV_COLUMNS.join(',');
  const rows = trades.map((t) =>
    CSV_COLUMNS.map((k) => csvEscape((t as unknown as Record<string, unknown>)[k])).join(',')
  );
  return [headers, ...rows].join('\n');
}

// —— 浏览器下载 ——
export function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

export function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
