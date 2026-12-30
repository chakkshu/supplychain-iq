import { Link } from 'react-router-dom';
import { useApp } from '../../store/AppContext.jsx';
import InfoNumber from '../ui/InfoNumber.jsx';
import StatusLED from '../ui/StatusLED.jsx';

const currentDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
}).format(new Date());

export default function TopBar() {
  const { summary, scenario, meta, loadSample, busy, sources } = useApp();
  const activeScenario = Object.values(scenario).some((value) => value !== 0);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-edge bg-bg-surface px-4 py-3 md:px-6">
      <div className="flex items-baseline gap-3">
        <Link to="/" className="font-mono text-xs font-bold uppercase tracking-widest text-accent hover:underline">
          SCIQ / OPS-20
        </Link>
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-primary md:text-3xl">
          SupplyChain IQ
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="hidden items-center gap-3 border-r border-edge pr-4 lg:flex">
          <InfoNumber
            value={meta.branches.length}
            unit="branches"
            source="Number of branches in the active dataset."
            showInfo={false}
            className="font-mono text-xs text-text-secondary"
          />
          <InfoNumber
            value={meta.products.length}
            unit="products"
            source="Number of distinct product IDs in the active dataset."
            showInfo={false}
            className="font-mono text-xs text-text-secondary"
          />
          {summary.kpis[1] && (
            <InfoNumber
              value={summary.kpis[1].value}
              unit={summary.kpis[1].unit}
              source={sources.stockoutRisk}
              showInfo={false}
              className={`font-mono text-xs ${summary.kpis[1].tone === 'critical' ? 'text-status-criticalText' : 'text-text-secondary'}`}
            />
          )}
        </div>

        <button
          type="button"
          onClick={loadSample}
          disabled={busy}
          className="border border-edge bg-bg-elevated px-3 py-1.5 font-mono text-xs uppercase text-text-secondary hover:border-accent hover:text-primary motion-safe-only disabled:opacity-60"
        >
          {busy ? 'Loading...' : 'Load sample data'}
        </button>

        {activeScenario && (
          <StatusLED state="warning" label="Scenario active" />
        )}

        <div className="hidden items-center gap-4 border-l border-edge pl-4 sm:flex">
          <StatusLED state="ok" label="Online" />
          <time className="font-mono text-xs text-text-secondary">{currentDate}</time>
        </div>
      </div>
    </header>
  );
}
