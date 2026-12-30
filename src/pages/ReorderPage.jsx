import { useInventory } from '../state/InventoryContext.jsx';
import { formatCurrency, formatDays, formatQuantity } from '../lib/format.js';
import BranchSelector from '../components/BranchSelector.jsx';
import CsvTool from '../components/CsvTool.jsx';
import MetricCard from '../components/MetricCard.jsx';
import Panel from '../components/Panel.jsx';
import ReorderTable from '../components/ReorderTable.jsx';

export default function ReorderPage() {
  const { selectedBranch, selectedBranchData } = useInventory();
  const { summary } = selectedBranchData;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-edge pb-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">SECTION 04 / REPLENISHMENT</div>
          <h2 className="font-display text-4xl font-bold uppercase tracking-wide text-primary">Reorder & CSV</h2>
          <p className="mt-1 text-sm text-text-secondary">
            {selectedBranch.name} ({selectedBranch.code}) / {formatQuantity(summary.skuCount, 'SKUs')} evaluated
          </p>
        </div>
        <BranchSelector id="reorder-branch" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Critical" code="ALM-01" value={formatQuantity(summary.critical, 'SKUs')} tone="critical" />
        <MetricCard label="Warning" code="ALM-02" value={formatQuantity(summary.warning, 'SKUs')} tone="warning" />
        <MetricCard label="Suggested order" code="ORD-03" value={formatCurrency(summary.totalOrderValueUsd)} tone="accent" />
        <MetricCard label="Average cover" code="COV-03" value={formatDays(summary.avgDaysOfCover)} />
      </div>

      <Panel title="Reorder queue" code="RORD-01">
        <ReorderTable />
      </Panel>

      <Panel title="Inventory CSV import / export" code="DATA-IO">
        <CsvTool />
      </Panel>
    </div>
  );
}
