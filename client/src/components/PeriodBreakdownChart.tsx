import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { BillEstimateDTO, IntervalConsumptionDTO } from '@powerpulse/shared';

interface PeriodBreakdownChartProps {
  intervals: IntervalConsumptionDTO[];
  billEstimate: BillEstimateDTO;
}

export function PeriodBreakdownChart({
  intervals,
  billEstimate,
}: PeriodBreakdownChartProps) {
  if (intervals.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-center px-4 rounded-2xl bg-ivory-50/70 border border-dashed border-sage-200 text-xs text-sage-600">
        Add readings in this period to view proportional breakdowns.
      </div>
    );
  }

  const showBillSplit =
    billEstimate.isConfigured &&
    (billEstimate.energyCharge > 0 || billEstimate.fixedCharge > 0);

  const normalCount = intervals.filter((i) => !i.isAlert).length;
  const alertCount = intervals.filter((i) => i.isAlert).length;

  const data = showBillSplit
    ? [
        {
          name: 'Energy Charge',
          value: billEstimate.energyCharge,
          color: '#5e8b80',
          display: `${billEstimate.currency} ${billEstimate.energyCharge.toFixed(2)}`,
        },
        {
          name: 'Fixed Charge',
          value: billEstimate.fixedCharge,
          color: '#d9945b',
          display: `${billEstimate.currency} ${billEstimate.fixedCharge.toFixed(2)}`,
        },
      ].filter((d) => d.value > 0)
    : [
        {
          name: 'Normal Intervals',
          value: normalCount,
          color: '#5e8b80',
          display: `${normalCount} interval${normalCount === 1 ? '' : 's'}`,
        },
        {
          name: 'Alert Intervals',
          value: alertCount,
          color: '#d9945b',
          display: `${alertCount} interval${alertCount === 1 ? '' : 's'}`,
        },
      ].filter((d) => d.value > 0);

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="tactile-pin" />
          <h3 className="text-sm font-bold text-sage-950">
            {showBillSplit ? 'Estimated Bill Split' : 'Interval Status Share'}
          </h3>
        </div>
        <span className="rounded-full bg-ivory-50 border border-sage-200 px-2 py-0.5 text-[10px] font-semibold text-sage-700">
          {showBillSplit ? 'ESTIMATE' : `${intervals.length} TOTAL`}
        </span>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={68}
              paddingAngle={3}
              stroke="#f7f4ee"
              strokeWidth={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(_value, _name, item) => [
                item?.payload?.display ?? '',
                item?.payload?.name ?? '',
              ]}
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #cadbd4',
                backgroundColor: '#1f2f2c',
                color: '#f7f4ee',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#f7f4ee' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-1.5 pt-2 border-t border-sage-200/70">
        {data.map((entry) => (
          <li
            key={entry.name}
            className="flex items-center justify-between text-xs text-sage-800"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold tabular-nums text-sage-950">
              {entry.display}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
