import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IntervalConsumptionDTO } from '@powerpulse/shared';

interface ConsumptionChartProps {
  intervals: IntervalConsumptionDTO[];
}

interface TooltipPayloadEntry {
  payload?: IntervalConsumptionDTO;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-2xl border border-sage-700 bg-sage-950 p-3.5 shadow-xl text-xs text-ivory-50 space-y-1.5 max-w-xs">
      <div className="font-mono font-semibold text-ivory-50 tabular-nums border-b border-sage-800 pb-1.5">
        {item.startDate} &rarr; {item.endDate} ({item.days}d)
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-sage-300">Interval usage</span>
        <span className="font-mono font-medium text-ivory-50 tabular-nums">
          {item.consumptionKwh.toFixed(2)} kWh
        </span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-sage-300">Average daily</span>
        <span className="font-mono font-semibold text-sage-300 tabular-nums">
          {item.avgDailyKwh.toFixed(2)} kWh/day
        </span>
      </div>
      {item.baselineDailyKwh !== null && (
        <div className="flex justify-between gap-4">
          <span className="text-sage-300">7-interval baseline</span>
          <span className="font-mono font-medium text-ivory-100 tabular-nums">
            {item.baselineDailyKwh.toFixed(2)} kWh/day
          </span>
        </div>
      )}
      {item.percentageDiff !== null && (
        <div className="flex justify-between gap-4">
          <span className="text-sage-300">Vs. baseline</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              item.isAlert ? 'text-terracotta-300' : 'text-ivory-100'
            }`}
          >
            {item.percentageDiff >= 0 ? '+' : ''}
            {item.percentageDiff.toFixed(1)}%
          </span>
        </div>
      )}
      {item.isAlert && (
        <div className="pt-1.5 mt-1 border-t border-terracotta-400/30 text-terracotta-300 font-medium leading-snug">
          Unusual usage alert (&ge;30% &amp; &ge;1 kWh/day above baseline)
        </div>
      )}
    </div>
  );
}

export function ConsumptionChart({ intervals }: ConsumptionChartProps) {
  if (intervals.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-sage-50/70 border border-dashed border-sage-300">
        <p className="text-sm font-semibold text-sage-800">
          No consumption intervals in this period
        </p>
        <p className="text-xs text-sage-600 mt-1 max-w-sm">
          At least two meter readings are needed to calculate consumption between dates, or expand the date range above.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-80" role="region" aria-label="Daily electricity consumption chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={intervals}
          margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
        >
          <defs>
            <linearGradient id="sageWaveArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5e8b80" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#a6c0b7" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="sageBarFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7da398" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#497067" stopOpacity={0.9} />
            </linearGradient>
            <linearGradient id="terracottaBarFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5b183" stopOpacity={0.98} />
              <stop offset="100%" stopColor="#c87b3e" stopOpacity={0.92} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#d8e3df" vertical={false} />
          <XAxis
            dataKey="endDate"
            tick={{ fontSize: 11, fill: '#3b5b54' }}
            tickLine={false}
            axisLine={{ stroke: '#cadbd4' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#3b5b54' }}
            tickLine={false}
            axisLine={{ stroke: '#cadbd4' }}
            unit=" kWh/d"
            width={74}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(94, 139, 128, 0.08)' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
          <Area
            type="monotone"
            dataKey="avgDailyKwh"
            fill="url(#sageWaveArea)"
            stroke="#5e8b80"
            strokeWidth={1.5}
            legendType="none"
            tooltipType="none"
          />
          <Bar
            dataKey="avgDailyKwh"
            name="Avg Daily Usage (kWh/day)"
            radius={[8, 8, 0, 0]}
            maxBarSize={38}
          >
            {intervals.map((entry) => (
              <Cell
                key={entry.readingId}
                fill={
                  entry.isAlert
                    ? 'url(#terracottaBarFill)'
                    : 'url(#sageBarFill)'
                }
              />
            ))}
          </Bar>
          <Line
            type="monotone"
            dataKey="baselineDailyKwh"
            name="7-Interval Baseline (kWh/day)"
            stroke="#1f2f2c"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 2.5, fill: '#1f2f2c', strokeWidth: 0 }}
            activeDot={{ r: 4 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
