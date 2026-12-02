import {
  Area,
  AreaChart,
  CartesianGrid,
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
    <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-sm text-[12px]">
      <div className="text-[var(--text-secondary)] mb-1 tabular-nums">
        {formatShortDateTime(pt.timestamp)}
      </div>
      <div className="flex items-center justify-between gap-6">
        <span className="text-[var(--text-secondary)]">Value</span>
        <span className="font-medium text-[var(--text-primary)] tabular-nums">
          {formatUsd(pt.totalValue)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-6 mt-0.5">
        <span className="text-[var(--text-secondary)]">Net change</span>
        <span
          className="font-medium tabular-nums"
          style={{ color: delta >= 0 ? 'var(--gain)' : 'var(--loss)' }}
        >
          {formatSignedUsd(delta)} ({deltaPct >= 0 ? '+' : ''}
          {deltaPct.toFixed(2)}%)
        </span>
      </div>
    </div>
  );
}

export function EquityChart({ data, startingBalance }: EquityChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center text-[13px] text-[var(--text-secondary)]">
        No equity history recorded yet.
      </div>
    );
  }

  const values = data.map((d) => d.totalValue);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const pad = Math.max(30, (maxVal - minVal) * 0.16);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="appleEquityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.06} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(ts) =>
              new Date(ts).toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
              })
            }
            stroke="transparent"
            tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={48}
          />
          <YAxis
            domain={[Math.floor(minVal - pad), Math.ceil(maxVal + pad)]}
            tickFormatter={(v) => `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            stroke="transparent"
            tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={58}
          />
          <Tooltip
            content={<CustomEquityTooltip startingBalance={startingBalance} />}
            cursor={{ stroke: 'var(--border-hairline)', strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="totalValue"
            stroke="var(--accent)"
            strokeWidth={1.5}
            fill="url(#appleEquityFill)"
            isAnimationActive={true}
            animationDuration={250}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
