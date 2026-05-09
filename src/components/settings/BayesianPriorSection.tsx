// Bayesian 先验三选一
import SectionCard from './SectionCard';
import { useSettings } from '../../hooks/useSettings';
import {
  PRIOR_PARAMS,
  type BayesianPrior
} from '../../types/settings';

const ITEMS: { key: BayesianPrior; title: string; sub: string }[] = [
  {
    key: 'conservative',
    title: '保守',
    sub: 'Beta(1, 2) — 默认偏低，需更多胜利证据'
  },
  {
    key: 'neutral',
    title: '中性',
    sub: 'Beta(1, 1) — 均匀先验，无主观倾向'
  },
  {
    key: 'optimistic',
    title: '乐观',
    sub: 'Beta(2, 1) — 默认偏高（不推荐新手）'
  }
];

export default function BayesianPriorSection() {
  const [settings, setSettings] = useSettings();
  return (
    <SectionCard
      title="贝叶斯先验"
      description="影响后验均值和 95% CI，特别是样本少时"
    >
      <div className="space-y-2">
        {ITEMS.map((it) => {
          const active = settings.bayesianPrior === it.key;
          const p = PRIOR_PARAMS[it.key];
          return (
            <button
              key={it.key}
              type="button"
              onClick={() =>
                setSettings((s) => ({ ...s, bayesianPrior: it.key }))
              }
              className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors ${
                active
                  ? 'bg-accent/[0.10] border-accent/55'
                  : 'bg-white/[0.03] border-white/[0.08] active:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-sm font-semibold ${
                    active ? 'text-accent' : 'text-white/85'
                  }`}
                >
                  {it.title}
                </span>
                <span className="text-[10px] text-white/40 num">
                  α={p.alpha}, β={p.beta}
                </span>
              </div>
              <p className="text-[11px] text-white/55 mt-0.5">{it.sub}</p>
            </button>
          );
        })}
      </div>
    </SectionCard>
  );
}
