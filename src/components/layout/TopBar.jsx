import StatusLED from '../ui/StatusLED.jsx';

const currentDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
}).format(new Date());

export default function TopBar() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-edge bg-bg-surface px-4 py-3 md:px-6">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">SCIQ / OPS-20</span>
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-primary md:text-3xl">
          SupplyChain IQ
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label htmlFor="branch-placeholder" className="flex items-center gap-2">
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-text-secondary">
            Branch
          </span>
          <select
            id="branch-placeholder"
            defaultValue="all"
            aria-label="Branch selector placeholder"
            className="border border-edge bg-bg-elevated px-3 py-1.5 font-mono text-xs text-text-primary focus:border-accent"
          >
            <option value="all">All 20 branches</option>
            <option value="br-01">BR-01 / Northgate Central</option>
          </select>
        </label>

        <div className="hidden items-center gap-4 border-l border-edge pl-4 sm:flex">
          <StatusLED state="ok" label="Online" />
          <time className="font-mono text-xs text-text-secondary">{currentDate}</time>
        </div>
      </div>
    </header>
  );
}
