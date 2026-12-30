import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../state/InventoryContext.jsx';
import { formatCurrency, formatDays, formatPercent, formatQuantity } from '../lib/format.js';
import AlertFeed from '../components/AlertFeed.jsx';
import MetricCard from '../components/MetricCard.jsx';
import Panel from '../components/Panel.jsx';

const SEVERITY = { critical: 0, warning: 1, overstock: 2, ok: 3 };

export default function DashboardPage() {
  const { branchDecisions, chainSummary, branches } = useInventory();

  const priorityAlerts = useMemo(
    () =>
      branchDecisions
        .flatMap(({ branch, decisions }) =>
          decisions
            .filter((decision) => decision.status === 'critical' || decision.status === 'warning')
            .map((decision) => ({
              branchCode: branch.code,
              branchName: branch.name,
              ...decision,
            }))
        )
        .sort((a, b) => (SEVERITY[a.status] ?? 9) - (SEVERITY[b.status] ?? 9) || (a.projectedStockoutDay ?? 999) - (b.projectedStockoutDay ?? 999))
        .slice(0, 8),
    [branchDecisions]
  );

  const distribution = [
    { key: 'critical', label: 'Critical', count: chainSummary.critical, bar: 'bg-status-critical', text: 'text-status-criticalText' },
    { key: 'warning', label: 'Warning', count: chainSummary.warning, bar: 'bg-status-warning', text: 'text-status-warningText' },
    { key: 'ok', label: 'OK', count: chainSummary.ok, bar: 'bg-status-ok', text: 'text-status-okText' },
    { key: 'overstock', label: 'Overstock', count: chainSummary.overstock, bar: 'bg-chart-stock', text: 'text-text-secondary' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-edge pb-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">SECTION 01 / LIVE POSTURE</div>
          <h2 className="font-display text-4xl font-bold uppercase tracking-wide text-primary">Control Room</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Chain-wide decision view across {formatQuantity(branches.length, 'branches')} and {formatQuantity(chainSummary.skuCount, 'branch-SKU pairs')}.
          </p>
        </div>
        <Link to="/reorder" className="border border-accent bg-accent px-4 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft">
          Open reorder queue
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Critical SKUs"
          code="ALM-01"
          value={formatQuantity(chainSummary.critical, 'SKUs')}
          caption="Below lead-time cover"
          tone="critical"
        />
        <MetricCard
          label="Warning SKUs"
          code="ALM-02"
          value={formatQuantity(chainSummary.warning, 'SKUs')}
          caption="At or near reorder point"
          tone="warning"
        />
        <MetricCard
          label="Suggested order"
          code="ORD-01"
          value={formatCurrency(chainSummary.totalOrderValueUsd)}
          caption={`${formatQuantity(chainSummary.totalRecommendedUnits, 'units')} across chain`}
          tone="accent"
        />
        <MetricCard
          label="Average cover"
          code="COV-01"
          value={formatDays(chainSummary.avgDaysOfCover)}
          caption={`${formatQuantity(chainSummary.totalUnitsOnHand, 'units')} on hand`}
          tone="default"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Priority alerts" code="ALM-FEED" className="lg:col-span-2">
          <AlertFeed alerts={priorityAlerts} />
        </Panel>

        <Panel title="Stock health distribution" code="DIST-01">
          <ul className="space-y-4">
            {distribution.map((item) => (
              <li key={item.key}>
                <div className="mb-1 flex items-center justify-between font-mono text-xs">
                  <span className={item.text}>{item.label}</span>
                  <span className="text-text-primary">
                    {formatQuantity(item.count, 'SKUs')} / {formatPercent(chainSummary.skuCount > 0 ? item.count / chainSummary.skuCount : 0)}
                  </span>
                </div>
                <div className="h-2 bg-bg-elevated">
                  <div
                    className={`h-full ${item.bar}`}
                    style={{ width: `${chainSummary.skuCount > 0 ? (item.count / chainSummary.skuCount) * 100 : 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
