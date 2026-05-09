// 月度盈亏：柱状（盈/亏分色）+ 累计折线
import { useMemo } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useTrades } from '../../hooks/useTrades';
import { computeMonthlySeries } from '../../lib/stats';

const COLOR = {
  ok: '#10b981',
  bad: '#ef4444',
  accent: '#2563eb',
  grid: 'rgba(255,255,255,0.06)',
  axis: 'rgba(255,255,255,0.18)',
  tickText: 'rgba(255,255,255,0.6)'
};

export default function MonthlyPnLChart() {
  const { trades } = useTrades();
  const data = useMemo(() => computeMonthlySeries(trades), [trades]);

  if (data.length === 0) {
    return (
      <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-1">
          月度盈亏
        </h3>
        <p className="text-white/40 text-sm py-6 text-center">
          尚无已结束的交易
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-3 pt-4">
      <div className="flex items-center justify-between mb-2 px-1">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55">
          月度盈亏
        </h3>
        <div className="flex items-center gap-3 text-[10px] text-white/45">
          <Legend swatch={<span className="w-2 h-2 rounded-sm bg-ok inline-block" />}>
            盈
          </Legend>
          <Legend swatch={<span className="w-2 h-2 rounded-sm bg-bad inline-block" />}>
            亏
          </Legend>
          <Legend
            swatch={<span className="w-3 h-0.5 bg-accent inline-block align-middle" />}
          >
            累计
          </Legend>
        </div>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 5, right: 6, left: -12, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={COLOR.grid} />
            <XAxis
              dataKey="monthLabel"
              tick={{ fill: COLOR.tickText, fontSize: 11 }}
              stroke={COLOR.axis}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: COLOR.tickText, fontSize: 11 }}
              stroke={COLOR.axis}
              tickLine={false}
              width={42}
            />
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.22)" />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              contentStyle={{
                background: 'rgba(17,22,58,0.96)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 12,
                fontSize: 12,
                color: 'white',
                padding: '8px 10px'
              }}
              labelStyle={{ color: 'rgba(255,255,255,0.55)' }}
              formatter={(value: number, name: string) => {
                const label =
                  name === 'pnl' ? '月度' : name === 'cumulative' ? '累计' : name;
                const sign = value >= 0 ? '+' : '−';
                return [`${sign}$${Math.abs(value).toFixed(2)}`, label];
              }}
            />
            <Bar dataKey="pnl" radius={[4, 4, 0, 0]} maxBarSize={36}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.pnl >= 0 ? COLOR.ok : COLOR.bad} />
              ))}
            </Bar>
            <Line
              dataKey="cumulative"
              type="monotone"
              stroke={COLOR.accent}
              strokeWidth={2}
              dot={{ r: 3, fill: COLOR.accent, stroke: 'none' }}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Legend({
  swatch,
  children
}: {
  swatch: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-1">
      {swatch}
      <span>{children}</span>
    </span>
  );
}
