import { useNavigate } from 'react-router-dom';
import { useInventory } from '../state/InventoryContext.jsx';
import { formatCurrency, formatDays, formatQuantity } from '../lib/format.js';
import Panel from '../components/Panel.jsx';

export default function BranchesPage() {
  const { branchDecisions, selectedBranchId, selectBranch } = useInventory();
  const navigate = useNavigate();

  const openBranch = (branchId) => {
    selectBranch(branchId);
    navigate('/');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-edge pb-4">
        <div className="font-mono text-xs uppercase tracking-widest text-accent">SECTION 03 / NETWORK STATUS</div>
        <h2 className="font-display text-4xl font-bold uppercase tracking-wide text-primary">Branch Network</h2>
        <p className="mt-1 text-sm text-text-secondary">
          {formatQuantity(branchDecisions.length, 'branches')} reporting stock posture and suggested replenishment value.
        </p>
      </div>

      <Panel title="20-branch rollup" code="NET-01">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Inventory summary by branch</caption>
            <thead>
              <tr className="border-b border-edge font-display text-xs uppercase tracking-widest text-text-secondary">
                <th scope="col" className="p-3">Branch</th>
                <th scope="col" className="p-3">Region</th>
                <th scope="col" className="p-3 text-right">Floor area</th>
                <th scope="col" className="p-3 text-right">Critical</th>
                <th scope="col" className="p-3 text-right">Warning</th>
                <th scope="col" className="p-3 text-right">Avg cover</th>
                <th scope="col" className="p-3 text-right">Order value</th>
                <th scope="col" className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {branchDecisions.map(({ branch, summary }) => (
                <tr
                  key={branch.id}
                  className={`border-b border-edge motion-safe-only ${
                    branch.id === selectedBranchId ? 'bg-bg-elevated' : 'hover:bg-bg-elevated'
                  }`}
                >
                  <td className="p-3">
                    <div className="font-medium text-primary">{branch.name}</div>
                    <div className="font-mono text-xs text-text-muted">{branch.code}</div>
                  </td>
                  <td className="p-3 text-text-secondary">{branch.region}</td>
                  <td className="p-3 text-right font-mono text-text-secondary">{formatQuantity(branch.floorAreaM2, 'm²')}</td>
                  <td className="p-3 text-right font-mono font-bold text-status-criticalText">{formatQuantity(summary.critical, 'SKUs')}</td>
                  <td className="p-3 text-right font-mono text-status-warningText">{formatQuantity(summary.warning, 'SKUs')}</td>
                  <td className="p-3 text-right font-mono text-text-secondary">{formatDays(summary.avgDaysOfCover)}</td>
                  <td className="p-3 text-right font-mono text-accent">{formatCurrency(summary.totalOrderValueUsd)}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => openBranch(branch.id)}
                      className="border border-edge bg-bg-base px-3 py-1 font-mono text-xs uppercase text-text-primary hover:border-accent motion-safe-only"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
