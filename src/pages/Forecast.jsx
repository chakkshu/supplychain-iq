import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import Panel from '../components/ui/Panel.jsx';
import { explainForecast } from '../lib/forecast.js';
import { useApp } from '../store/AppContext.jsx';
import { colors } from '../theme/tokens.js';

export default function Forecast() {
  const { meta, baseline, simulation, sources } = useApp();
  const [branch, setBranch] = useState(meta.branches[0] ?? '');
  const [product, setProduct] = useState(meta.products[0]?.product_id ?? '');

  const key = `${branch}|${product}`;
  const selected = useMemo(
    () => simulation.forecasts.find((entry) => `${entry.branch}|${entry.product}` === key) ?? null,
    [simulation.forecasts, key]
  );
  const baseSelected = useMemo(
    () => baseline.forecasts.find((entry) => `${entry.branch}|${entry.product}` === key) ?? null,
    [baseline.forecasts, key]
  );

  const chartData = useMemo(() => {
    if (!selected) return [];
    const historyTail = (selected.history ?? []).slice(-28);
    const historyDates = (selected.historyDates ?? []).slice(-28);
    const historical = historyTail.map((value, index) => ({
      label: historyDates[index]?.slice(5) ?? `T-${historyTail.length - index}`,
      actual: value,
      expected: null,
      band: null,
      bandWidth: null,
      lower: null,
      upper: null,
    }));
    const future = selected.series.map((value, index) => {
      const baseValue = baseSelected?.series?.[index] ?? value;
      const factor = baseValue > 0 ? value / baseValue : 1;
      const lower = (baseSelected?.lower?.[index] ?? value * 0.9) * factor;
      const upper = (baseSelected?.upper?.[index] ?? value * 1.1) * factor;
      return {
        label: `D+${index + 1}`,
        actual: null,
        expected: value,
        band: lower,
        bandWidth: Math.max(0, upper - lower),
        lower,
        upper,
      };
    });
    return [...historical, ...future];
  }, [selected, baseSelected]);

  const totalExpected = selected
    ? Number(selected.series.reduce((sum, value) => sum + value, 0).toFixed(1))
    : 0;
  const firstLower = selected ? Math.min(...chartData.filter((row) => row.lower !== null).map((row) => row.lower)) : 0;
  const firstUpper = selected ? Math.max(...chartData.filter((row) => row.upper !== null).map((row) => row.upper)) : 0;
  const drivers = selected?.drivers ?? { festivalUplift: 0, weekendEffect: 0, trend: 0 };

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs uppercase tracking-widest text-accent">03 / DEMAND FORECASTING</div>
        <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Forecast Explorer</h2>
        <p className="mt-1 text-sm text-text-secondary">Holt-Winters weekly seasonality with seasonal-naive fallback and festival uplift.</p>
      </div>

      <div className="flex flex-wrap gap-4 border border-edge bg-bg-surface p-4">
        <label className="flex flex-col gap-1 font-display text-xs uppercase tracking-widest text-text-secondary">
          Branch
          <select
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            className="min-w-[200px] border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs text-text-primary focus:border-accent"
          >
            {meta.branches.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-display text-xs uppercase tracking-widest text-text-secondary">
          Product
          <select
            value={product}
            onChange={(event) => setProduct(event.target.value)}
            className="min-w-[200px] border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs text-text-primary focus:border-accent"
          >
            {meta.products.map((item) => (
              <option key={item.product_id} value={item.product_id}>
                {item.product_id} · {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-1 flex-wrap items-end gap-6">
          <div title={sources.forecastDemand}>
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">14-day expected ⓘ</div>
            <InfoNumber value={totalExpected} unit="units / 14d" source={sources.forecastDemand} className="font-mono text-lg font-bold text-accent" />
          </div>
          <div title="10th to 90th percentile residual-based forecast band.">
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">P10–P90 band ⓘ</div>
            <InfoNumber
              value={Math.round(firstLower)}
              unit="units"
              source="Lower bound = expected minus 1.2816 × residual standard deviation (10th percentile)."
              className="font-mono text-sm text-text-primary"
            />
            {' – '}
            <InfoNumber
              value={Math.round(firstUpper)}
              unit="units"
              source="Upper bound = expected plus 1.2816 × residual standard deviation (90th percentile)."
              className="font-mono text-sm text-text-primary"
            />
          </div>
        </div>
      </div>

      <Panel
        title={`${branch} / ${product} · 28d history + 14d forecast`}
        code="FC-01"
        subtitle="Shaded band marks the 10th–90th percentile confidence interval (units)"
      >
        <div className="h-80 w-full" title="Expected demand, historical sales, and residual-based 10th–90th percentile confidence band, all in units.">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={colors.bg.grid} strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke={colors.text.muted} tick={{ fontSize: 10, fill: colors.text.muted }} />
              <YAxis stroke={colors.text.muted} tick={{ fontSize: 10, fill: colors.text.muted }} label={{ value: 'units', angle: -90, position: 'insideLeft', fill: colors.text.muted, fontSize: 10 }} />
              <Tooltip
                contentStyle={{ backgroundColor: colors.bg.elevated, border: `1px solid ${colors.bg.edge}`, color: colors.text.primary, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}
                formatter={(value, name) => [`${Number(value).toFixed(1)} units`, name]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: colors.text.secondary }} />
              <Area dataKey="band" stackId="band" stroke="none" fill="transparent" isAnimationActive={false} legendType="none" />
              <Area
                dataKey="bandWidth"
                name="P10–P90 band"
                stackId="band"
                stroke="none"
                fill={colors.chart.forecast}
                fillOpacity={0.25}
                isAnimationActive={false}
              />
              <Line dataKey="actual" name="Actual sales" stroke={colors.chart.stock} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="expected" name="Expected forecast" stroke={colors.accent.DEFAULT} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="Explain forecast" code="FC-02" subtitle="Drivers learned from historical festival days, weekends, and trend">
        <p className="border-l-2 border-accent bg-bg-elevated p-4 font-mono text-sm text-text-primary">
          {explainForecast({
            expected: selected?.series[0] ?? 0,
            lower: selected ? Math.min(...selected.lower) : 0,
            upper: selected ? Math.max(...selected.upper) : 0,
            drivers,
          })}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="border border-edge bg-bg-elevated p-3" title={sources.festivalUplift ?? 'Learned ratio of festival-day demand to normal-day demand.'}>
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">Festival uplift ⓘ</div>
            <InfoNumber
              value={drivers.festivalUplift}
              unit="%"
              decimals={1}
              source="Learned percentage uplift of historical festival-day demand versus normal-day demand."
              className="mt-1 font-mono text-lg font-bold text-accent"
            />
          </div>
          <div className="border border-edge bg-bg-elevated p-3" title="Percentage difference between weekend and weekday average demand.">
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">Weekend effect ⓘ</div>
            <InfoNumber
              value={drivers.weekendEffect}
              unit="%"
              decimals={1}
              source="Percentage difference between weekend and weekday average historical demand."
              className="mt-1 font-mono text-lg font-bold text-text-primary"
            />
          </div>
          <div className="border border-edge bg-bg-elevated p-3" title="Holt-Winters level trend expressed as percentage change per day.">
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">Trend ⓘ</div>
            <InfoNumber
              value={drivers.trend}
              unit="% / day"
              decimals={1}
              source="Holt-Winters trend component divided by the smoothed level, expressed per day."
              className="mt-1 font-mono text-lg font-bold text-text-primary"
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}
