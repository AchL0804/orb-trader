// Kelly 仓位面板：Full / Half / Quarter，Quarter 推荐
// 仓位 = 账户资金 × Kelly 分数（每笔风险预算）
import { useMemo } from 'react';
import { useSettings } from '../../hooks/useSettings';
import { useTrades } from '../../hooks/useTrades';
import { posteriorStats } from '../../lib/bayesian';
import { computeKelly } from '../../lib/kelly';
import { computeOverview } from '../../lib/stats';
import { fmtUsd } from '../../lib/format';
import { PRIOR_PARAMS } from '../../types/settings';

const SAMPLE_THRESHOLD = 5;
const RELIABILITY_THRESHOLD = 50;

export default function KellyPanel() {
  const { trades } = useTrades();
  const [settings] = useSettings();

  const stats = useMemo(
    () => computeOverview(trades, settings.hkdRate),
    [trades, settings.hkdRate]
  );
  const prior = PRIOR_PARAMS[settings.bayesianPrior];
  const post = useMemo(
    () => posteriorStats(stats.wins, stats.losses, prior.alpha, prior.beta),
    [stats.wins, stats.losses, prior.alpha, prior.beta]
  );

  const sample = stats.wins + stats.losses;
  const kelly = useMemo(
    () => computeKelly(post.mean, stats.avgWin, stats.avgLoss),
    [post.mean, stats.avgWin, stats.avgLoss]
  );

  // —— 各种"无法计算"早返 ——
  if (sample < SAMPLE_THRESHOLD) {
    return (
      <Wrapper>
        <Empty>
          <strong>样本不足</strong>（{sample} / {SAMPLE_THRESHOLD}）
          <span className="block text-white/45 mt-0.5">
            完成至少 {SAMPLE_THRESHOLD} 笔有输有赢的交易后，建议才有意义
          </span>
        </Empty>
      </Wrapper>
    );
  }
  if (kelly == null) {
    return (
      <Wrapper>
        <Empty>
          <strong>尚无亏损样本</strong>
          <span className="block text-white/45 mt-0.5">
            无法计算赔率 b = avg_win / avg_loss
          </span>
        </Empty>
      </Wrapper>
    );
  }
  if (kelly.f <= 0) {
    return (
      <Wrapper>
        <div className="bg-bad/[0.08] border border-bad/30 rounded-xl px-3 py-2.5 text-xs text-bad">
          <strong className="text-sm">Kelly = {(kelly.f * 100).toFixed(1)}% ≤ 0</strong>
          <p className="text-bad/85 mt-0.5 leading-snug">
            当前样本无正期望（p × b &lt; 1 − p）。复盘策略或暂停交易，
            不要试图加仓"扳回来"。
          </p>
        </div>
        <div className="text-[10px] text-white/40 mt-2 num leading-relaxed">
          p = {(post.mean * 100).toFixed(1)}% · b ={' '}
          {kelly.b.toFixed(2)} · 边际 = {kelly.edge.toFixed(3)}
        </div>
      </Wrapper>
    );
  }

  // —— 正常 Kelly ——
  const account = settings.accountUsd;
  const fullPos = account * kelly.f;
  const halfPos = account * (kelly.f / 2);
  const quarterPos = account * (kelly.f / 4);

  return (
    <Wrapper headerSub={`p = ${(post.mean * 100).toFixed(0)}% · b = ${kelly.b.toFixed(2)}`}>
      {sample < RELIABILITY_THRESHOLD && (
        <div className="bg-bad/[0.08] border border-bad/30 rounded-xl px-3 py-2 mb-3 text-xs leading-snug flex gap-2 items-start">
          <svg
            viewBox="0 0 16 16"
            className="w-3.5 h-3.5 mt-0.5 flex-none text-bad"
            fill="currentColor"
          >
            <path d="M8 1.5l7 12.5H1L8 1.5z" />
          </svg>
          <div className="text-bad">
            <strong>
              当前样本 {sample} 笔（&lt; {RELIABILITY_THRESHOLD}），Kelly 推荐不可靠
            </strong>
            <p className="text-bad/85 mt-0.5">
              先用 1% 固定风险跑 {RELIABILITY_THRESHOLD}+ 笔，
              <strong>不要因为 Kelly 数字就加仓</strong>
            </p>
          </div>
        </div>
      )}
      <div className="space-y-2">
        <KellyRow
          label="Full"
          symbol="1×"
          fraction={kelly.f}
          usd={fullPos}
          tone="bad"
          warning
        />
        <KellyRow
          label="Half"
          symbol="½"
          fraction={kelly.f / 2}
          usd={halfPos}
          tone="warn"
        />
        <KellyRow
          label="Quarter"
          symbol="¼"
          fraction={kelly.f / 4}
          usd={quarterPos}
          tone="ok"
          recommended
        />
      </div>

      <div className="bg-bad/[0.06] border border-bad/25 rounded-xl px-3 py-2 mt-3 text-[11px] text-bad/95 leading-snug">
        <strong>Full Kelly 太激进</strong>
        ：实际胜率不及预期会导致大幅回撤；新手优先 Quarter。
      </div>

      <div className="text-[10px] text-white/40 mt-2 num leading-relaxed">
        每笔风险预算 = 账户 × Kelly 分数（不是名义仓位市值）
      </div>
    </Wrapper>
  );
}

function Wrapper({
  children,
  headerSub
}: {
  children: React.ReactNode;
  headerSub?: string;
}) {
  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55">
          Kelly 仓位建议
        </h3>
        {headerSub && (
          <span className="text-[10px] text-white/40 num">{headerSub}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-xs text-white/60 py-3 text-center">{children}</div>
  );
}

function KellyRow({
  label,
  symbol,
  fraction,
  usd,
  tone,
  recommended,
  warning
}: {
  label: string;
  symbol: string;
  fraction: number;
  usd: number;
  tone: 'ok' | 'warn' | 'bad';
  recommended?: boolean;
  warning?: boolean;
}) {
  const toneText =
    tone === 'ok' ? 'text-ok' : tone === 'warn' ? 'text-warn' : 'text-bad';
  const toneBg =
    tone === 'ok'
      ? 'bg-ok/[0.06] border-ok/25'
      : tone === 'warn'
        ? 'bg-warn/[0.06] border-warn/25'
        : 'bg-bad/[0.06] border-bad/25';

  return (
    <div className={`rounded-xl border ${toneBg} px-3 py-2.5 flex items-center gap-3`}>
      <span className={`num font-mono text-sm w-6 text-right ${toneText}`}>
        {symbol}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{label}</span>
          {recommended && (
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-ok/20 text-ok font-bold">
              推荐
            </span>
          )}
          {warning && (
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-bad/20 text-bad font-bold">
              激进
            </span>
          )}
        </div>
        <div className="text-[11px] text-white/45 num">
          {(fraction * 100).toFixed(1)}% 账户
        </div>
      </div>
      <div className={`num font-semibold text-base ${toneText}`}>
        {fmtUsd(usd)}
      </div>
    </div>
  );
}
