import { useMemo, useState } from 'react';
import ActionCard from '../components/ui/ActionCard.jsx';
import KPICard from '../components/ui/KPICard.jsx';
import Panel from '../components/ui/Panel.jsx';
import { useApp } from '../store/AppContext.jsx';

const FILTERS = ['All', 'Pending', 'Approved', 'Dismissed'];
const PRIORITY_RANK = { critical: 0, warning: 1, routine: 2 };

export default function ActionQueue() {
  const { summary, approveAction, dismissAction, sources } = useApp();
  const [filter, setFilter] = useState('All');

  const sorted = useMemo(
    () => [...summary.actionView].sort(
      (a, b) =>
        (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
        b.impactValue - a.impactValue
    ),
    [summary.actionView]
  );

  const visible = filter === 'All' ? sorted : sorted.filter((action) => action.status === filter.toLowerCase());
  const approvedCount = summary.actionView.filter((action) => action.status === 'approved').length;
  const dismissedCount = summary.actionView.filter((action) => action.status === 'dismissed').length;

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs uppercase tracking-widest text-accent">05 / ACTION QUEUE</div>
        <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Decision Tickets</h2>
        <p className="mt-1 text-sm text-text-secondary">Approved actions update impact totals in real time.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KPICard
          label="Approved impact"
          value={summary.approvedImpact}
          unit="USD"
          tone="ok"
          source={sources.approvedImpact}
        />
        <KPICard
          label="Total active impact"
          value={summary.activeImpact}
          unit="USD"
          tone="accent"
          source={sources.profitProtected}
        />
        <KPICard
          label="Approved actions"
          value={approvedCount}
          unit="actions"
          tone="default"
          source="Count of optimizer action tickets marked approved in this session."
        />
      </div>

      <Panel
        title="Prioritized actions"
        code="AQ-01"
        subtitle={`${sorted.length} generated tickets · ${dismissedCount} dismissed`}
        actions={
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter actions by status">
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setFilter(name)}
                aria-pressed={filter === name}
                className={`border px-3 py-1.5 font-mono text-xs uppercase motion-safe-only ${
                  filter === name
                    ? 'border-accent bg-accent text-text-inverse'
                    : 'border-edge bg-bg-elevated text-text-secondary hover:text-primary'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        }
      >
        {visible.length === 0 ? (
          <p className="font-mono text-xs text-text-muted">No actions match this filter.</p>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {visible.slice(0, 60).map((action) => (
              <ActionCard
                key={action.id}
                action={{ ...action, source: sources.impactValue }}
                onApprove={approveAction}
                onDismiss={dismissAction}
              />
            ))}
          </div>
        )}
        {visible.length > 60 && (
          <p className="mt-4 font-mono text-xs text-text-muted">Showing first 60 of {visible.length} tickets.</p>
        )}
      </Panel>
    </div>
  );
}
