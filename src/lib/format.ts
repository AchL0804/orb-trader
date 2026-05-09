// 数字 / 货币格式化

export function fmtUsd(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '$ —';
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

export function fmtHkd(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return 'HK$ —';
  return `HK$${n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

export function fmtPrice(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(decimals);
}

export function fmtPct(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

export function fmtSignedUsd(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '$ —';
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}
