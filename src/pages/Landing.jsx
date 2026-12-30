import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import { useApp } from '../store/AppContext.jsx';

const NODE_COUNT = 20;
const CENTER = { x: 400, y: 280 };

function nodePosition(index) {
  const angle = (index / NODE_COUNT) * Math.PI * 2 - Math.PI / 2;
  return {
    x: CENTER.x + Math.cos(angle) * 315,
    y: CENTER.y + Math.sin(angle) * 205,
  };
}

const SEVERITY_FILL = {
  critical: 'fill-status-critical',
  warning: 'fill-status-warning',
  ok: 'fill-status-ok',
};

const SEVERITY_STROKE = {
  critical: 'stroke-status-critical',
  warning: 'stroke-status-warning',
  ok: 'stroke-accent',
};

export default function Landing() {
  const { summary, loadSample, busy, sources } = useApp();
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();

  const tickerItems = summary.kpis.length > 0
    ? summary.kpis.map((kpi) => ({ label: kpi.label, value: kpi.value, unit: kpi.unit, source: kpi.source }))
    : [
        { label: 'Forecast demand', value: 0, unit: 'units / 14d', source: sources.forecastDemand },
        { label: 'Stockout risk', value: 0, unit: '%', source: sources.stockoutRisk },
      ];

  const heatmapByIndex = new Map(summary.branchHeatmap.map((row, index) => [index, row]));

  const handleSample = () => {
    loadSample();
    navigate('/intake');
  };

  return (
    <div className="min-h-screen bg-bg-base bg-blueprint font-body text-text-primary">
      <div
        className="overflow-hidden border-b border-edge bg-bg-elevated py-2"
        aria-label="Live network metrics ticker"
      >
        <div className={`flex w-max gap-10 px-4 font-mono text-xs uppercase tracking-wider ${reducedMotion ? '' : 'animate-[ticker_36s_linear_infinite]'}`}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center gap-10" aria-hidden={copy === 1}>
              {tickerItems.map((item) => (
                <span key={`${copy}-${item.label}`} className="flex items-center gap-2">
                  <span className="text-accent">◆</span>
                  <span className="text-text-secondary">{item.label}:</span>
                  <InfoNumber
                    value={item.value}
                    unit={item.unit}
                    source={item.source}
                    showInfo={false}
                    className="font-mono text-xs font-bold text-text-primary"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header className="flex items-center justify-between border-b border-edge px-6 py-4">
        <Link to="/" className="font-display text-2xl font-bold uppercase tracking-wide text-primary">
          SupplyChain <span className="text-accent">IQ</span>
        </Link>
        <nav aria-label="Landing navigation" className="flex items-center gap-4 font-mono text-xs uppercase">
          <Link to="/intake" className="text-text-secondary hover:text-primary motion-safe-only">Intake</Link>
          <Link to="/dashboard" className="border border-accent bg-accent px-3 py-2 font-bold text-text-inverse hover:bg-accent-soft motion-safe-only">
            Console
          </Link>
        </nav>
      </header>

      <main className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-10 lg:grid-cols-2 lg:py-16">
        <section>
          <div className="font-mono text-xs uppercase tracking-widest text-accent">SCIQ / 20-BRANCH CONTROL NETWORK</div>
          <h1 className="mt-3 font-display text-5xl font-bold uppercase leading-[0.95] tracking-wide text-primary sm:text-6xl">
            Stop stockouts<br /><span className="text-accent">before they happen</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary">
            Turn messy daily sales, stock, supplier, and festival data into ranked decisions across 20 branches.
            Forecast demand, expose hidden risk, and simulate scenarios entirely in your browser.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="border border-accent bg-accent px-6 py-3 font-display text-lg font-bold uppercase tracking-wider text-text-inverse shadow-glow-accent hover:bg-accent-soft motion-safe-only"
            >
              Launch Console →
            </Link>
            <button
              type="button"
              onClick={handleSample}
              disabled={busy}
              className="border border-edge bg-bg-surface px-5 py-3 font-mono text-xs uppercase tracking-wider text-text-primary hover:border-accent motion-safe-only disabled:opacity-60"
            >
              {busy ? 'Loading sample...' : 'Load sample data'}
            </button>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {tickerItems.slice(0, 3).map((item) => (
              <div key={item.label} className="border-l-2 border-accent bg-bg-surface p-3">
                <div className="font-display text-xs uppercase tracking-widest text-text-muted">{item.label}</div>
                <div className="mt-1 text-lg font-bold">
                  <InfoNumber value={item.value} unit={item.unit} source={item.source} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Network topology" className="relative border border-edge bg-bg-surface shadow-panel rounded-panel p-3">
          <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-accent" />
          <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-accent" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-accent" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-accent" />
          <div className="flex items-center justify-between border-b border-edge px-2 pb-2 font-mono text-xs uppercase tracking-widest text-text-muted">
            <span>LIVE NETWORK / 1 DC → 20 BRANCHES</span>
            <span className="text-accent">PULSE OK</span>
          </div>
          <svg viewBox="0 0 800 560" className="h-auto w-full" role="img" aria-label="One warehouse connected to 20 branch nodes with amber and red risk alerts">
            {Array.from({ length: NODE_COUNT }, (_, index) => {
              const pos = nodePosition(index);
              const severity = heatmapByIndex.get(index)?.severity ?? 'ok';
              return (
                <motion.line
                  key={`line-${index}`}
                  x1={CENTER.x}
                  y1={CENTER.y}
                  x2={pos.x}
                  y2={pos.y}
                  strokeWidth="1.4"
                  strokeDasharray="6 10"
                  className={`${SEVERITY_STROKE[severity]} opacity-45`}
                  animate={reducedMotion ? { opacity: 0.45 } : { opacity: [0.2, 0.85, 0.2], strokeDashoffset: [0, -32] }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 2.4 + (index % 5) * 0.4, repeat: Infinity, ease: 'linear' }}
                />
              );
            })}

            <circle cx={CENTER.x} cy={CENTER.y} r="62" className="fill-none stroke-edge" strokeDasharray="3 6" />
            <rect
              x={CENTER.x - 42}
              y={CENTER.y - 30}
              width="84"
              height="60"
              className="fill-bg-elevated stroke-accent"
              strokeWidth="2"
            />
            <text x={CENTER.x} y={CENTER.y - 3} textAnchor="middle" className="fill-accent font-mono text-xs font-bold uppercase">
              CENTRAL DC
            </text>
            <text x={CENTER.x} y={CENTER.y + 16} textAnchor="middle" className="fill-text-secondary font-mono text-[10px] uppercase">
              HUB / 01
            </text>

            {Array.from({ length: NODE_COUNT }, (_, index) => {
              const pos = nodePosition(index);
              const row = heatmapByIndex.get(index);
              const severity = row?.severity ?? 'ok';
              const blink = severity !== 'ok' && !reducedMotion;
              return (
                <g key={`node-${index}`}>
                  <motion.circle
                    cx={pos.x}
                    cy={pos.y}
                    r="19"
                    className="fill-none"
                    strokeWidth="1.5"
                    animate={blink ? { r: [13, 23, 13], opacity: [0.7, 0.05, 0.7] } : { r: 13, opacity: 0.2 }}
                    transition={blink ? { duration: 1.6 + (index % 4) * 0.3, repeat: Infinity } : { duration: 0 }}
                  >
                    <title>{`${row?.branch ?? `Branch ${index + 1}`}: ${row?.atRisk ?? 0} at-risk SKUs ⓘ ${sources.branchRiskScore}`}</title>
                  </motion.circle>
                  <motion.circle
                    cx={pos.x}
                    cy={pos.y}
                    r="11"
                    className={SEVERITY_FILL[severity]}
                    animate={blink ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
                    transition={blink ? { duration: 1.2 + (index % 3) * 0.3, repeat: Infinity } : { duration: 0 }}
                  >
                    <title>{`${row?.branch ?? `Branch ${index + 1}`}: ${row?.riskScore ?? 0} risk score ⓘ ${sources.branchRiskScore}`}</title>
                  </motion.circle>
                  <text x={pos.x} y={pos.y + 3} textAnchor="middle" className="fill-bg-base font-mono text-[8px] font-bold">
                    {String(index + 1).padStart(2, '0')}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap justify-center gap-5 border-t border-edge px-2 pt-2 font-mono text-[10px] uppercase tracking-wider text-text-muted">
            <span className="flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full bg-status-ok" /> Healthy</span>
            <span className="flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full bg-status-warning" /> Warning</span>
            <span className="flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full bg-status-critical" /> Critical</span>
          </div>
        </section>
      </main>

      <style>{`@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </div>
  );
}
