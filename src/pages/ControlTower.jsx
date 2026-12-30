import { Link } from 'react-router-dom';
import ActionCard from '../components/ui/ActionCard.jsx';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import KPICard from '../components/ui/KPICard.jsx';
import Panel from '../components/ui/Panel.jsx';
import { useApp } from '../store/AppContext.jsx';

const HEAT_TONE = {
  critical: 'border-status-critical bg-status-criticalWash text-status-criticalText',
  warning: 'border-status-warning bg-status-warningWash text-status-warningText',
  ok: 'border-status-ok bg-status-okWash text-status-okText',
};

export default function ControlTower() {
  const { summary, sources, approveAction, dismissAction, scenario, cleaningReport } = useApp();
  const criticalActions = summary.actionView
    .filter((action) => action.status === 'pending')
    .sort((a, b) => (a.priority === 'critical' ? -1 : 1) - (b.priority === 'critical' ? -1 : 1) || b.impactValue - a.impactValue)
    .slice(0, 5);
  const scenarioActive = Object.values(scenario).some((value) => value !== 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">01 / CONTROL TOWER</div>
          <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Network Overview</h2>
          <p className="mt-1 text-sm text-text-secondary">
            20 branches · {cleaningReport?.counts?.censoredDemandEstimated ?? 0} censored demand rows recovered
          </p>
        </div>
        <Link
          to="/simulator"
          className="border border-edge bg-bg-elevated px-4 py-2 font-mono text-xs uppercase text-text-secondary hover:border-accent hover:text-primary motion-safe-only"
        >
          {scenarioActive ? 'Scenario active · open simulator →' : 'Open simulator →'}
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {summary.kpis.map((kpi) => (
          <KPICard
            key={kpi.key}
            label={kpi.label}
            value={kpi.value}
            unit={kpi.unit}
            tone={kpi.tone}
            source={kpi.source}
          />
        ))}
      </div>

      <Panel
        title="20-Branch Risk Heatmap"
        code="CT-01"
        subtitle="Risk exposure per branch across all products · hover or focus a cell for source details"
        actions={
          <Link to="/risk" className="font-mono text-xs uppercase text-accent hover:underline">
            Risk center →
          </Link>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {summary.branchHeatmap.map((branch) => (
            <div
              key={branch.id}
              tabIndex={0}
              title={`${branch.branch}: ${sources.branchRiskScore}`}
              className={`border-l-2 border p-3 ${HEAT_TONE[branch.severity] ?? HEAT_TONE.ok}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold">{branch.code}</span>
                <span className="font-mono text-[10px] uppercase">{branch.severity}</span>
              </div>
              <div className="mt-1 truncate font-display text-base font-semibold uppercase tracking-wide text-text-primary">
                {branch.branch}
              </div>
              <div className="mt-2 flex flex-col gap-1 font-mono text-xs">
                <InfoNumber
                  value={branch.riskScore}
                  unit="% risk"
                  source={sources.branchRiskScore}
                  showInfo={false}
                />
                <InfoNumber
                  value={branch.atRisk}
                  unit="at-risk SKUs"
                  source="Count of branch-product pairs projected to stock out within 14 days."
                  showInfo={false}
                />
                <InfoNumber
                  value={branch.waste}
                  unit="USD waste"
                  source={sources.wasteValue}
                  showInfo={false}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="Top 5 Critical Actions"
        code="CT-02"
        subtitle="Prioritized by severity then modeled impact"
        actions={
          <Link to="/actions" className="font-mono text-xs uppercase text-accent hover:underline">
            Full action queue →
          </Link>
        }
      >
        {criticalActions.length === 0 ? (
          <p className="font-mono text-xs text-text-muted">No pending actions. Review the Risk Center for details.</p>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {criticalActions.map((action) => (
              <ActionCard
                key={action.id}
                action={{ ...action, source: sources.impactValue }}
                onApprove={approveAction}
                onDismiss={dismissAction}
              />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
