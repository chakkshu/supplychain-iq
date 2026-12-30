import { useMemo } from 'react';
import { useInventory } from '../state/InventoryContext.jsx';
import { buildForecastSeries } from '../lib/forecasting.js';
import { formatCurrency, formatDays, formatQuantity } from '../lib/format.js';
import BranchSelector from '../components/BranchSelector.jsx';
import ForecastChart from '../components/ForecastChart.jsx';
import MetricCard from '../components/MetricCard.jsx';
import Panel from '../components/Panel.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ForecastPage() {
  const {
    branches,
    skus,
    selectedBranch,
    selectedSku,
    selectedSkuCode,
    selectedSkuHistory,
    selectedBranchData,
    horizonDays,
    changeHorizonDays,
    selectSku,
  } = useInventory();

  const decision = useMemo(
    () => selectedBranchData.decisions.find((item) => item.skuCode === selectedSku.code),
    [selectedBranchData.decisions, selectedSku.code]
  );

  const series = useMemo(
    () => buildForecastSeries(selectedSkuHistory, decision?.forecast ?? [], 14, selectedSku.unit),
    [selectedSkuHistory, decision?.forecast, selectedSku.unit]
  );

  const unit = selectedSku.unit;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-edge pb-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">SECTION 02 / FORECAST ENGINE</div>
          <h2 className="font-display text-4xl font-bold uppercase tracking-wide text-primary">Demand Forecast</h2>
          <p className="mt-1 text-sm text-text-secondary">
            In-browser exponential smoothing with trend and weekly seasonality over {formatQuantity(selectedSkuHistory.length, 'days')} of history.
          </p>
        </div>
        <StatusBadge status={decision?.status ?? 'ok'} />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <BranchSelector id="forecast-branch" />
        <label htmlFor="sku-select" className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider text-text-secondary">
          <span className="font-display font-semibold">SKU</span>
          <select
            id="sku-select"
            value={selectedSkuCode}
            onChange={(event) => selectSku(event.target.value)}
            className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-sm text-text-primary focus:border-accent"
          >
            {skus.map((sku) => (
              <option key={sku.code} value={sku.code}>
                {sku.code} / {sku.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="horizon-select" className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider text-text-secondary">
          <span className="font-display font-semibold">Horizon</span>
          <select
            id="horizon-select"
            value={horizonDays}
            onChange={(event) => changeHorizonDays(event.target.value)}
            className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-sm text-text-primary focus:border-accent"
          >
            {[7, 14, 21, 30].map((days) => (
              <option key={days} value={days}>{formatQuantity(days, 'days')}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Avg daily demand" code="DEM-01" value={formatQuantity(decision?.avgDailyDemand ?? 0, `${unit}/day`)} tone="accent" />
        <MetricCard label="On hand" code="INV-01" value={formatQuantity(decision?.onHand ?? 0, unit)} caption={selectedBranch.name} />
        <MetricCard label="Safety stock" code="STK-01" value={formatQuantity(decision?.safetyStock ?? 0, unit)} caption="95% service target" />
        <MetricCard label="Reorder point" code="ROP-01" value={formatQuantity(decision?.reorderPoint ?? 0, unit)} tone="warning" />
        <MetricCard label="Days of cover" code="COV-02" value={formatDays(decision?.daysOfCover ?? 0)} />
        <MetricCard
          label="Projected stockout"
          code="OUT-01"
          value={decision?.projectedStockoutDay != null ? formatDays(decision.projectedStockoutDay) : 'None in horizon'}
          tone={decision?.projectedStockoutDay != null ? 'critical' : 'ok'}
        />
        <MetricCard label="Suggested order" code="ORD-02" value={formatQuantity(decision?.recommendedOrder ?? 0, unit)} tone="accent" />
        <MetricCard label="Order value" code="VAL-02" value={formatCurrency(decision?.orderValueUsd ?? 0)} />
      </div>

      <Panel title={`${selectedSku.name} / ${selectedBranch.code}`} code="FCST-01">
        <ForecastChart series={series} unit={unit} skuName={`${selectedSku.name} at ${selectedBranch.name}`} />
      </Panel>

      <Panel title="SKU parameters" code="SPEC-01">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Supplier</dt>
            <dd className="mt-1 text-sm text-text-primary">{selectedSku.supplier}</dd>
          </div>
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Lead time</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{formatQuantity(selectedSku.leadTimeDays, 'days')}</dd>
          </div>
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Shelf life</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{formatQuantity(selectedSku.shelfLifeDays, 'days')}</dd>
          </div>
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Pack size</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{formatQuantity(selectedSku.packSize, unit)}</dd>
          </div>
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Unit cost</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{formatCurrency(selectedSku.unitCostUsd)}/{unit}</dd>
          </div>
          <div>
            <dt className="font-display text-xs uppercase tracking-wider text-text-secondary">Demand volatility</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{formatQuantity(decision?.demandStdDev ?? 0, `${unit}/day`)}</dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}
