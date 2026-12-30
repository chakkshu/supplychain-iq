import { useMemo } from 'react';
import { useInventory } from '../state/InventoryContext.jsx';
import { formatCurrency, formatDays, formatQuantity } from '../lib/format.js';
import StatusBadge from './StatusBadge.jsx';

const SEVERITY = { critical: 0, warning: 1, overstock: 2, ok: 3 };

export default function ReorderTable() {
  const { selectedBranch, selectedBranchData, setStock } = useInventory();

  const rows = useMemo(
    () =>
      [...selectedBranchData.decisions].sort(
        (a, b) => (SEVERITY[a.status] ?? 9) - (SEVERITY[b.status] ?? 9) || a.skuCode.localeCompare(b.skuCode)
      ),
    [selectedBranchData.decisions]
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Reorder decisions for {selectedBranch.name} ({selectedBranch.code})
        </caption>
        <thead>
          <tr className="border-b border-edge font-display text-xs uppercase tracking-widest text-text-secondary">
            <th scope="col" className="p-3">SKU</th>
            <th scope="col" className="p-3 text-right">On hand</th>
            <th scope="col" className="p-3 text-right">Avg demand</th>
            <th scope="col" className="p-3 text-right">Reorder point</th>
            <th scope="col" className="p-3 text-right">Cover</th>
            <th scope="col" className="p-3 text-right">Order qty</th>
            <th scope="col" className="p-3 text-right">Order value</th>
            <th scope="col" className="p-3">Status</th>
            <th scope="col" className="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.skuCode} className="border-b border-edge hover:bg-bg-elevated motion-safe-only">
              <td className="p-3">
                <div className="font-medium text-primary">{row.skuName}</div>
                <div className="font-mono text-xs text-text-muted">{row.skuCode} / {row.category}</div>
              </td>
              <td className="p-3 text-right font-mono text-text-primary">{formatQuantity(row.onHand, row.unit)}</td>
              <td className="p-3 text-right font-mono text-text-secondary">
                {formatQuantity(row.avgDailyDemand, `${row.unit}/day`)}
              </td>
              <td className="p-3 text-right font-mono text-text-secondary">{formatQuantity(row.reorderPoint, row.unit)}</td>
              <td className="p-3 text-right font-mono text-text-secondary">{formatDays(row.daysOfCover)}</td>
              <td className="p-3 text-right font-mono font-bold text-accent">
                {formatQuantity(row.recommendedOrder, row.unit)}
              </td>
              <td className="p-3 text-right font-mono text-text-secondary">{formatCurrency(row.orderValueUsd)}</td>
              <td className="p-3"><StatusBadge status={row.status} /></td>
              <td className="p-3 text-right">
                <button
                  type="button"
                  disabled={row.recommendedOrder === 0}
                  onClick={() => setStock(selectedBranch.id, row.skuCode, row.onHand + row.recommendedOrder)}
                  className="border border-accent bg-accent px-3 py-1 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft disabled:cursor-not-allowed disabled:border-edge disabled:bg-bg-elevated disabled:text-text-muted"
                >
                  Receive
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
