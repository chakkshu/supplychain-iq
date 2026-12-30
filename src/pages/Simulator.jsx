import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import Panel from '../components/ui/Panel.jsx';
import RadialGauge from '../components/ui/RadialGauge.jsx';
import { useApp } from '../store/AppContext.jsx';
import { colors } from '../theme/tokens.js';

const SLIDERS = [
  { key: 'festivalChangePct', label: 'Festival change', min: -50, max: 100, step: 5, unit: '%', source: 'Percentage change applied to forecast demand on festival days relative to baseline.' },
  { key: 'supplierDelayDays', label: 'Supplier delay', min: 0, max: 14, step: 1, unit: 'days', source: 'Additional delivery delay in days, shifting expected delivery dates and lowering supplier reliability.' },
  { key: 'priceChangePct', label: 'Price change', min: -30, max: 50, step: 5, unit: '%', source: 'Percentage change applied to selling price when computing scenario margin and profit.' },
  { key: 'rainfallImpactPct', label: 'Rainfall impact', min: -50, max: 50, step: 5, unit: '%', source: 'Percentage demand change on high-rainfall days (above 5 mm) relative to baseline.' },
  { key: 'promoIntensity', label: 'Promotion intensity', min: 0, max: 100, step: 5, unit: '%', source: 'Promotional uplift applied to all forecast demand, up to +50% at 100% intensity.' },
];

export default function Simulator() {
  const {
    scenario,
    setScenario,
    resetScenario,
    simulation,
    scenarioSummary,
    summary,
    changedActions,
    sources,
  } = useApp();

  const [compare, setCompare] = useState(true);

  const scenarioStockoutPct = scenarioSummary.kpis.find((kpi) => kpi.key === 'stockoutRisk')?.value ?? 0;
  const baselineStockoutPct = summary.kpis.find((kpi) => kpi.key === 'stockoutRisk')?.value ?? 0;
  const baselineProfit = simulation.baseline.profit ?? 0;
  const scenarioProfit = simulation.profit ?? 0;

  const baselineByBranch = new Map(
    summary.branchHeatmap.map((row) => [row.code, row.atRisk])
  );
  const branchData = scenarioSummary.branchHeatmap.map((row) => ({
    name: row.code,
    scenario: row.atRisk,
    baseline: baselineByBranch.get(row.code) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">06 / SCENARIO SIMULATOR</div>
          <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">What-If Console</h2>
          <p className="mt-1 text-sm text-text-secondary">Recalculates forecasts, risks, and optimizer actions in real time.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 font-mono text-xs uppercase text-text-secondary">
            <input
              type="checkbox"
              checked={compare}
              onChange={(event) => setCompare(event.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Compare to baseline
          </label>
          <button
            type="button"
            onClick={resetScenario}
            className="border border-edge bg-bg-elevated px-4 py-2 font-mono text-xs uppercase text-text-primary hover:border-accent motion-safe-only"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 w-full">
        <div className="min-w-0 self-start">
          <Panel title="Scenario levers" code="SM-01" subtitle="Drag a slider to stress-test the network">
            <div className="space-y-6">
              {SLIDERS.map((lever) => (
                <div key={lever.key} title={lever.source}>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`slider-${lever.key}`}
                      className="font-display text-sm font-semibold uppercase tracking-wider text-text-secondary"
                    >
                      {lever.label} ⓘ
                    </label>
                    <InfoNumber
                      value={scenario[lever.key]}
                      unit={lever.unit}
                      source={lever.source}
                      showInfo={false}
                      className="font-mono text-sm font-bold text-accent"
                    />
                  </div>
                  <input
                    id={`slider-${lever.key}`}
                    type="range"
                    min={lever.min}
                    max={lever.max}
                    step={lever.step}
                    value={scenario[lever.key]}
                    onChange={(event) => setScenario({ [lever.key]: Number(event.target.value) })}
                    className="mt-2 w-full accent-accent"
                  />
                  <div className="flex justify-between font-mono text-[10px] text-text-muted">
                    <span>{lever.min} {lever.unit}</span>
                    <span>{lever.max} {lever.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-6 min-w-0">
          <div className="grid gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
            <Panel title="Live stockout gauge" code="SM-02" className="min-w-0">
              <RadialGauge
                value={scenarioStockoutPct}
                label="Stockout risk"
                source={sources.stockoutRisk}
              />
              {compare && (
                <div className="mt-3 border-t border-edge pt-3 font-mono text-xs">
                  <span className="text-text-secondary">Baseline: </span>
                  <InfoNumber
                    value={baselineStockoutPct}
                    unit="%"
                    source={sources.stockoutRisk}
                    showInfo={false}
                  />
                  <span className="ml-2 text-text-secondary">Δ: </span>
                  <InfoNumber
                    value={simulation.deltas.stockoutProbability}
                    unit="pp"
                    source={sources.stockoutProbabilityDelta}
                    showInfo={false}
                  />
                </div>
              )}
            </Panel>

            <Panel title="Profit comparison" code="SM-03" subtitle="14-day expected gross margin less expiry waste and transfer cost" className="min-w-0">
              <div className="grid gap-4 sm:grid-cols-3">
                {compare && (
                  <div className="border-l-2 border-chart-stock bg-bg-elevated p-3" title="Baseline 14-day expected profit.">
                    <div className="font-display text-xs uppercase tracking-widest text-text-muted">Baseline profit ⓘ</div>
                    <InfoNumber
                      value={baselineProfit}
                      unit="USD"
                      source="Baseline 14-day expected gross margin (revenue minus cost) less expiry waste and transfer cost."
                      className="mt-1 font-mono text-xl font-bold text-text-primary"
                    />
                  </div>
                )}
                <div className="border-l-2 border-accent bg-bg-elevated p-3" title="Scenario 14-day expected profit.">
                  <div className="font-display text-xs uppercase tracking-widest text-text-muted">Scenario profit ⓘ</div>
                  <InfoNumber
                    value={scenarioProfit}
                    unit="USD"
                    source="Scenario 14-day expected gross margin less expiry waste and transfer cost."
                    className="mt-1 font-mono text-xl font-bold text-accent"
                  />
                </div>
                <div className="border-l-2 border-status-ok bg-bg-elevated p-3" title="Scenario profit minus baseline profit.">
                  <div className="font-display text-xs uppercase tracking-widest text-text-muted">Profit delta ⓘ</div>
                  <InfoNumber
                    value={simulation.deltas.profit}
                    unit="USD"
                    source={sources.profitDelta}
                    className="mt-1 font-mono text-xl font-bold text-status-okText"
                  />
                </div>
              </div>
              <div className="mt-4 border-t border-edge pt-3 font-mono text-xs text-text-secondary">
                <span>Forecast demand: </span>
                <InfoNumber
                  value={scenarioSummary.kpis[0]?.value ?? 0}
                  unit={scenarioSummary.kpis[0]?.unit ?? 'units / 14d'}
                  source={sources.forecastDemand}
                  showInfo={false}
                />
                <span className="ml-4">Expiry waste: </span>
                <InfoNumber
                  value={scenarioSummary.kpis[2]?.value ?? 0}
                  unit="USD"
                  source={sources.expiryWaste}
                  showInfo={false}
                />
              </div>
            </Panel>
          </div>

          <Panel title="Branch at-risk SKU comparison" code="SM-04" subtitle="At-risk branch-product pairs within 14 days (SKUs)">
            <div className="h-72 w-full" title="Bar chart of at-risk SKUs per branch; compare scenario against baseline when enabled.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={colors.bg.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke={colors.text.muted} tick={{ fontSize: 10, fill: colors.text.muted }} />
                  <YAxis stroke={colors.text.muted} tick={{ fontSize: 10, fill: colors.text.muted }} label={{ value: 'SKUs', angle: -90, position: 'insideLeft', fill: colors.text.muted, fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: colors.bg.elevated, border: `1px solid ${colors.bg.edge}`, color: colors.text.primary, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}
                    formatter={(value, name) => [`${value} SKUs`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: colors.text.secondary }} />
                  {compare && <Bar dataKey="baseline" name="Baseline" fill={colors.chart.stock} isAnimationActive={false} />}
                  <Bar dataKey="scenario" name="Scenario" fill={colors.accent.DEFAULT} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Changed actions" code="SM-05" subtitle={`${changedActions.length} action tickets differ from baseline`}>
            {changedActions.length === 0 ? (
              <p className="font-mono text-xs text-text-muted">Scenario matches baseline — move a slider to see changes.</p>
            ) : (
              <div className="overflow-x-auto border border-edge">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead className="bg-bg-elevated font-display text-xs uppercase tracking-widest text-text-secondary">
                    <tr className="border-b border-edge">
                      <th className="p-3">Change</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Branch / Product</th>
                      <th className="p-3 text-right" title="Recommended action quantity in units.">Quantity</th>
                      <th className="p-3 text-right" title="Scenario impact in USD.">Impact</th>
                      <th className="p-3 text-right" title="Impact change versus baseline in USD.">Δ Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {changedActions.slice(0, 40).map((action, index) => (
                      <tr key={`${action.change}-${action.type}-${action.branch}-${action.product}-${index}`} className="border-b border-edge">
                        <td className="p-3 font-mono text-xs text-accent">{action.change}</td>
                        <td className="p-3 font-mono text-xs text-text-primary">{action.type}</td>
                        <td className="p-3 font-mono text-xs text-text-secondary">{action.branch} / {action.product}</td>
                        <td className="p-3 text-right">
                          <InfoNumber value={action.quantity} unit="units" source={sources.quantity} showInfo={false} className="font-mono text-xs" />
                        </td>
                        <td className="p-3 text-right">
                          <InfoNumber value={action.impactValue} unit="USD" source={sources.impactValue} showInfo={false} className="font-mono text-xs" />
                        </td>
                        <td className="p-3 text-right">
                          <InfoNumber value={action.deltaImpact} unit="USD" source={sources.impactValue} showInfo={false} className="font-mono text-xs" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
