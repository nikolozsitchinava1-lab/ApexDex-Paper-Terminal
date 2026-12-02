import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EquityPoint } from '../types/trading';
import { formatShortDateTime, formatSignedUsd, formatUsd } from '../utils/format';

interface EquityChartProps {
  data: EquityPoint[];
  startingBalance: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: EquityPoint;
  }>;
  startingBalance: number;
}

function CustomEquityTooltip({ active, payload, startingBalance }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const delta = pt.totalValue - startingBalance;
  const deltaPct = startingBalance > 0 ? (delta / startingBalance) * 100 : 0;

  return (
    <div className="rounded-lg border border-white/[0.12] bg-[#14151A] px-3.5 py-2.5 shadow-xl text-xs">
      <div className="text-zinc-400 mb-1.5 font-mono">{formatShortDateTime(pt.timestamp)}</div>
      <div className="flex items-center justify-between gap-6 mb-1">
        <span className="text-zinc-400">Portfolio Equity</span>
        <span className="font-mono font-semibold text-zinc-100 tabular-nums">
          {formatUsd(pt.totalValue)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-6 mb-1">
        <span className="text-zinc-400">Net vs Start</span>
        <span
          className={`font-mono font-medium tabular-nums ${
            delta >= 0 ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {formatSignedUsd(delta)} ({deltaPct >= 0 ? '+' : ''}
          {deltaPct.toFixed(2)}%)
        </span>
      </div>
      <div className="flex items-center justify-between gap-6 text-zinc-500 pt-1 border-t border-white/[0.06]">
        <span>Cash / Open</span>
        <span className="font-mono tabular-nums">
          {formatUsd(pt.cashBalance, true)} / {formatUsd(pt.unrealizedValue, true)}
        </span>
      </div>
    </div>
  );
}

export function EquityChart({ data, startingBalance }: EquityChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-sm text-zinc-500">
        No equity history recorded yet.
      </div>
    );
  }

  const values = data.map((d) => d.totalValue);
  const minVal = Math.min(...values, startingBalance);
  const maxVal = Math.max(...values, startingBalance);
  const pad = Math.max(40, (maxVal - minVal) * 0.18);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(ts) =>
              new Date(ts).toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
              })
            }
            stroke="#52525b"
            tick={{ fill: '#71717a', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={false}
            minTickGap={36}
          />
          <YAxis
            domain={[Math.floor(minVal - pad), Math.ceil(maxVal + pad)]}
            tickFormatter={(v) => `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            stroke="#52525b"
            tick={{ fill: '#71717a', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={false}
            width={68}
          />
          <Tooltip content={<CustomEquityTooltip startingBalance={startingBalance} />} />
          <ReferenceLine
            y={startingBalance}
            stroke="rgba(255,255,255,0.16)"
            strokeDasharray="3 3"
          />
          <Area
            type="monotone"
            dataKey="totalValue"
            stroke="#8B5CF6"
            strokeWidth={2}
            fill="url(#equityGradient)"
            isAnimationActive={true}
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
