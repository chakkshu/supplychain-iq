import { useReducedMotion } from 'framer-motion';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import tokens from '../theme/tokens.js';
import { formatQuantity } from '../lib/format.js';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const unit = payload[0]?.payload?.unit ?? 'units';
  return (
    <div className="border border-edge bg-bg-base p-3 font-mono text-xs text-text-primary shadow-lg">
      <div className="mb-2 font-bold uppercase text-accent">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="text-text-secondary">{entry.name}</span>
          <span>{entry.value === null ? '--' : formatQuantity(entry.value, unit)}</span>
        </div>
      ))}
    </div>
  );
}

export default function ForecastChart({ series, unit = 'units', skuName }) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="h-80 w-full" role="img" aria-label={`Demand history and forecast for ${skuName} in ${unit}`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <CartesianGrid stroke={tokens.colors.bg.grid} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fill: tokens.colors.text.muted, fontFamily: tokens.fonts.mono, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: tokens.colors.bg.edge }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: tokens.colors.text.muted, fontFamily: tokens.fonts.mono, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: tokens.colors.bg.edge }}
            tickFormatter={(value) => formatQuantity(value, unit)}
            width={72}
          />
          <Tooltip content={<ChartTooltip />} />
          <Legend
            wrapperStyle={{ fontFamily: tokens.fonts.mono, fontSize: 11, color: tokens.colors.text.secondary }}
          />
          <ReferenceLine x="T+1" stroke={tokens.colors.accent.DEFAULT} strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="upper"
            name="Upper bound"
            stroke={tokens.colors.chart.band}
            strokeDasharray="2 4"
            fill={tokens.colors.chart.band}
            fillOpacity={0.28}
            isAnimationActive={!reducedMotion}
            animationDuration={tokens.motion.normal * 1000}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="actual"
            name="Actual demand"
            stroke={tokens.colors.chart.demand}
            strokeWidth={2}
            dot={false}
            isAnimationActive={!reducedMotion}
            animationDuration={tokens.motion.normal * 1000}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            name="Forecast"
            stroke={tokens.colors.chart.forecast}
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            isAnimationActive={!reducedMotion}
            animationDuration={tokens.motion.normal * 1000}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="lower"
            name="Lower bound"
            stroke={tokens.colors.chart.band}
            strokeDasharray="2 4"
            dot={false}
            isAnimationActive={!reducedMotion}
            animationDuration={tokens.motion.normal * 1000}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
