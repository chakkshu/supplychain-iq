import Papa from 'papaparse';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import KPICard from '../components/ui/KPICard.jsx';
import Panel from '../components/ui/Panel.jsx';
import { useApp } from '../store/AppContext.jsx';

function downloadActionsCsv(actions = []) {
  const csv = Papa.unparse(
    actions.map((action) => ({
      id: action.id,
      type: action.type,
      branch: action.branch,
      product: action.product,
      quantityUnits: action.quantity,
      reason: action.reason,
      impactValueUSD: action.impactValue,
      priority: action.priority,
      status: action.status,
    }))
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'supplychain-iq-actions.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { summary, cleaningReport, meta, sources, scenario, simulation } = useApp();
  const counts = cleaningReport?.counts ?? {};
  const statusCounts = summary.actionView.reduce((acc, action) => {
    acc[action.status] = (acc[action.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">08 / EXECUTIVE REPORTS</div>
          <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Impact Summary</h2>
          <p className="mt-1 text-sm text-text-secondary">Exportable decision ledger and data-quality audit.</p>
        </div>
        <button
          type="button"
          onClick={() => downloadActionsCsv(summary.actionView)}
          className="border border-accent bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase text-text-inverse shadow-glow-accent hover:bg-accent-soft motion-safe-only"
        >
          Download CSV ↓
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KPICard label="Profit protected" value={summary.activeImpact} unit="USD" tone="ok" source={sources.profitProtected} />
        <KPICard label="Waste avoided" value={summary.wasteAvoided} unit="USD" tone="warning" source={sources.wasteAvoided} />
        <KPICard label="Service level" value={summary.serviceLevel} unit="%" tone={summary.serviceLevel >= 85 ? 'ok' : 'warning'} source={sources.serviceLevel} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Action ledger status" code="RP-01" subtitle="Current session decisions" actions={
          <InfoNumber value={summary.actionView.length} unit="actions" source="Total optimizer action tickets generated for the active dataset." className="font-mono text-xs text-accent" />
        }>
          <div className="grid grid-cols-3 gap-3">
            {['approved', 'pending', 'dismissed'].map((status) => (
              <div key={status} className="border-l-2 border-accent bg-bg-elevated p-3" title="Count of action tickets in this status.">
                <div className="font-display text-xs uppercase tracking-widest text-text-muted">{status}</div>
                <InfoNumber
                  value={statusCounts[status] ?? 0}
                  unit="actions"
                  source={`Number of ${status} action tickets in the current session.`}
                  className="mt-1 font-mono text-2xl font-bold text-text-primary"
                />
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-edge pt-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-text-secondary">Approved impact</span>
              <InfoNumber value={summary.approvedImpact} unit="USD" source={sources.approvedImpact} showInfo={false} />
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Baseline 14d profit</span>
              <InfoNumber value={simulation.baseline.profit} unit="USD" source={sources.profitDelta} showInfo={false} />
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Scenario active</span>
              <span className={Object.values(scenario).some((value) => value !== 0) ? 'text-status-warningText' : 'text-status-okText'}>
                {Object.values(scenario).some((value) => value !== 0) ? 'YES' : 'NO'}
              </span>
            </div>
          </div>
        </Panel>

        <Panel title="Data-quality audit" code="RP-02" subtitle={cleaningReport?.source ?? 'Active cleaning report'}>
          <div className="space-y-2 font-mono text-xs">
            {[
              { label: 'Duplicates removed', value: counts.duplicatesRemoved?.total ?? 0, unit: 'rows', source: 'Exact duplicate rows removed from all uploaded tables.' },
              { label: 'Gap days filled', value: counts.gapDaysFilled ?? 0, unit: 'days', source: 'Missing dates filled between first and last observation.' },
              { label: 'Negative stock clamped', value: counts.negativeStockClamped ?? 0, unit: 'rows', source: 'Negative stock values clamped to zero.' },
              { label: 'Supplier names normalized', value: counts.supplierNamesNormalized ?? 0, unit: 'rows', source: 'Variant supplier names mapped to canonical names.' },
              { label: 'Censored demand estimated', value: counts.censoredDemandEstimated ?? 0, unit: 'rows', source: 'Hidden demand estimated for zero-stock zero-sales rows.' },
              { label: 'Censored units recovered', value: counts.censoredUnitsAdded ?? 0, unit: 'units', source: 'Total units added back from censored-demand estimation.' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 border-b border-edge pb-2" title={row.source}>
                <span className="text-text-secondary">{row.label} ⓘ</span>
                <InfoNumber value={row.value} unit={row.unit} source={row.source} showInfo={false} />
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-text-secondary">Coverage</span>
              <InfoNumber
                value={meta.branches.length}
                unit="branches"
                source="Branches in the active dataset."
                showInfo={false}
              />
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
