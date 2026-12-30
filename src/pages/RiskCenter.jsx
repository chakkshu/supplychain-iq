import { useState } from 'react';
import DataTable from '../components/ui/DataTable.jsx';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import Panel from '../components/ui/Panel.jsx';
import RadialGauge from '../components/ui/RadialGauge.jsx';
import { useApp } from '../store/AppContext.jsx';

const TABS = ['Stockout', 'Expiry', 'Supplier', 'Imbalance'];

const SEVERITY_COLUMNS = [
  { key: 'severity', header: 'Severity', mono: true, source: 'critical = within 2 days or >=50% unsold, warning = within 5 days, otherwise ok.' },
];

export default function RiskCenter() {
  const { summary, sources } = useApp();
  const [tab, setTab] = useState('Stockout');

  const stockoutColumns = [
    { key: 'branch', header: 'Branch', source: 'Branch from the active dataset.' },
    { key: 'product', header: 'Product', source: 'Product ID from the active dataset.' },
    ...SEVERITY_COLUMNS,
    { key: 'daysToStockout', header: 'Stockout in', unit: 'days', align: 'right', mono: true, source: sources.daysToStockout },
    { key: 'shortfallUnits', header: 'Shortfall', unit: 'units', align: 'right', mono: true, source: sources.shortfallUnits },
  ];

  const expiryColumns = [
    { key: 'branch', header: 'Branch', source: 'Branch from the active dataset.' },
    { key: 'product', header: 'Product', source: 'Product ID from the active dataset.' },
    ...SEVERITY_COLUMNS,
    { key: 'daysToExpiry', header: 'Expires in', unit: 'days', align: 'right', mono: true, source: sources.daysToExpiry },
    { key: 'daysToSell', header: 'Days to sell', unit: 'days', align: 'right', mono: true, source: sources.daysToSell },
    { key: 'unsoldUnits', header: 'Unsold', unit: 'units', align: 'right', mono: true, source: sources.unsoldUnits },
    { key: 'wasteValue', header: 'Waste', unit: 'USD', align: 'right', mono: true, tone: 'critical', source: sources.wasteValue },
  ];

  const supplierColumns = [
    { key: 'supplier', header: 'Supplier', source: 'Canonical supplier name after normalization.' },
    { key: 'onTimeRate', header: 'On-time rate', unit: '%', align: 'right', mono: true, source: sources.onTimeRate },
    { key: 'fillRate', header: 'Fill rate', unit: '%', align: 'right', mono: true, source: sources.fillRate },
    { key: 'averageDelayDays', header: 'Avg delay', unit: 'days', align: 'right', mono: true, source: sources.averageDelayDays },
    { key: 'delayStdDev', header: 'Delay σ', unit: 'days', align: 'right', mono: true, source: sources.delayStdDev },
    { key: 'reliabilityScore', header: 'Reliability', unit: '%', align: 'right', mono: true, source: sources.reliabilityScore },
  ];

  const imbalanceColumns = [
    { key: 'product', header: 'Product', source: 'Product ID from the active dataset.' },
    { key: 'branch', header: 'Branch', source: 'Branch from the active dataset.' },
    { key: 'type', header: 'Position', mono: true, source: 'Surplus = stock exceeds 14-day need; Shortage = stock below 14-day need.' },
    ...SEVERITY_COLUMNS,
    { key: 'stock', header: 'On hand', unit: 'units', align: 'right', mono: true, source: sources.onHand },
    { key: 'need14Days', header: '14d need', unit: 'units', align: 'right', mono: true, source: sources.need14Days },
    { key: 'unitsToMove', header: 'To move', unit: 'units', align: 'right', mono: true, source: sources.unitsToMove },
  ];

  // Percentages shown in gauges are derived from the exact counts in each table.
  const stockoutPct = summary.kpis.find((kpi) => kpi.key === 'stockoutRisk')?.value ?? 0;
  const reliabilityPct = summary.kpis.find((kpi) => kpi.key === 'supplierReliability')?.value ?? 0;
  const expiryExposurePct = summary.branchHeatmap.length > 0
    ? Number(((summary.expiryRows.length / Math.max(1, summary.stockoutRows.length + summary.expiryRows.length)) * 100).toFixed(1))
    : 0;
  const shortageSharePct = summary.imbalanceRows.length > 0
    ? Number(((summary.imbalanceRows.filter((row) => row.type === 'Shortage').length / summary.imbalanceRows.length) * 100).toFixed(1))
    : 0;

  const gaugeForTab = {
    Stockout: { value: stockoutPct, label: 'Stockout risk', source: sources.stockoutRisk },
    Expiry: { value: expiryExposurePct, label: 'Expiry share of alerts', source: 'Share of combined stockout and expiry alerts that are expiry risks.' },
    Supplier: { value: reliabilityPct, label: 'Supplier reliability', source: sources.supplierReliability },
    Imbalance: { value: shortageSharePct, label: 'Shortage share', source: 'Share of branch-product imbalance rows that are shortages versus surpluses.' },
  }[tab];

  const rowsForTab = {
    Stockout: { columns: stockoutColumns, rows: summary.stockoutRows },
    Expiry: { columns: expiryColumns, rows: summary.expiryRows },
    Supplier: { columns: supplierColumns, rows: summary.supplierRows.map((row) => ({ ...row, id: row.supplier, onTimeRate: Number((row.onTimeRate * 100).toFixed(1)), fillRate: Number((row.fillRate * 100).toFixed(1)) })) },
    Imbalance: { columns: imbalanceColumns, rows: summary.imbalanceRows },
  }[tab];

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs uppercase tracking-widest text-accent">04 / RISK CENTER</div>
        <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Exposure Monitor</h2>
        <p className="mt-1 text-sm text-text-secondary">Severity-sorted stockout, expiry, supplier, and network imbalance diagnostics.</p>
      </div>

      <div role="tablist" aria-label="Risk categories" className="flex flex-wrap gap-2 border-b border-edge pb-3">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={`border px-4 py-2 font-display text-sm font-semibold uppercase tracking-wider motion-safe-only ${
              tab === name
                ? 'border-accent bg-accent text-text-inverse'
                : 'border-edge bg-bg-surface text-text-secondary hover:border-accent hover:text-primary'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Panel title="Risk gauge" code="RK-01">
          <RadialGauge value={gaugeForTab.value} label={gaugeForTab.label} source={gaugeForTab.source} />
          <div className="mt-4 space-y-2 border-t border-edge pt-3 font-mono text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Rows in view</span>
              <InfoNumber
                value={rowsForTab.rows.length}
                unit="rows"
                source="Number of records matching the selected risk tab."
                showInfo={false}
              />
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Critical</span>
              <InfoNumber
                value={rowsForTab.rows.filter((row) => row.severity === 'critical').length}
                unit="rows"
                source="Records with critical severity in the selected tab."
                showInfo={false}
              />
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Warning</span>
              <InfoNumber
                value={rowsForTab.rows.filter((row) => row.severity === 'warning').length}
                unit="rows"
                source="Records with warning severity in the selected tab."
                showInfo={false}
              />
            </div>
          </div>
        </Panel>

        <Panel title={`${tab} risks`} code="RK-02" subtitle="Scroll horizontally on narrow screens · click a column header to sort">
          <DataTable columns={rowsForTab.columns} rows={rowsForTab.rows} />
        </Panel>
      </div>
    </div>
  );
}
