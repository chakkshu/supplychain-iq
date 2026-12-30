import { formatCurrency, formatQuantity } from '../../lib/format.js';

const TYPE_BADGE = {
  Reorder: 'border-accent bg-accent-wash text-accent',
  Transfer: 'border-chart-stock bg-bg-elevated text-text-secondary',
  Discount: 'border-status-warning bg-status-warningWash text-status-warningText',
  Bundle: 'border-status-ok bg-status-okWash text-status-okText',
  Split: 'border-edge bg-bg-elevated text-text-primary',
  Hold: 'border-status-critical bg-status-criticalWash text-status-criticalText',
};

function formatImpact(impact, impactUnit = 'USD') {
  if (typeof impact === 'string') return impact;
  if (typeof impact !== 'number' || !Number.isFinite(impact)) return 'No estimate';
  return impactUnit === 'USD'
    ? formatCurrency(impact)
    : formatQuantity(impact, impactUnit);
}

export default function ActionCard({ action = {}, onApprove, onDismiss }) {
  const type = TYPE_BADGE[action.type] ? action.type : 'Reorder';

  return (
    <article className="relative flex overflow-hidden border border-edge bg-bg-surface shadow-panel">
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-accent" />

      <div className="relative flex w-24 shrink-0 flex-col justify-between border-r border-dashed border-edge bg-bg-elevated p-3">
        <span aria-hidden="true" className="absolute -top-2 -right-2 h-4 w-4 rounded-full border border-edge bg-bg-base" />
        <span aria-hidden="true" className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border border-edge bg-bg-base" />
        <span className="font-mono text-xs text-text-muted">{action.ticketCode ?? 'ACT-000'}</span>
        <span className={`inline-block border px-2 py-1 font-mono text-xs font-bold uppercase tracking-wider ${TYPE_BADGE[type]}`}>
          {type}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-semibold uppercase tracking-wide text-primary">
              {action.title ?? 'Pending action'}
            </h3>
            {action.status && action.status !== 'pending' && (
              <span className="border border-edge bg-bg-elevated px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-status-okText">
                {action.status}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">{action.detail ?? 'No detail provided.'}</p>
          {typeof action.quantity === 'number' && (
            <p
              className="mt-1 font-mono text-xs text-text-muted"
              title="Recommended quantity in units, including 15% safety stock for reorders."
            >
              {action.quantity} units ⓘ
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="group relative" title={action.source ?? 'Modeled financial impact of the action in USD, computed by generateActions.'}>
            <div className="font-display text-xs uppercase tracking-widest text-text-muted">Impact estimate ⓘ</div>
            <div className="font-mono text-lg font-bold text-accent">
              {formatImpact(action.impact, action.impactUnit)}
            </div>
            {action.source && (
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-0 z-50 hidden w-64 border border-edge bg-bg-elevated p-2 font-body text-xs normal-case leading-snug text-text-secondary shadow-elevated group-hover:block group-focus-within:block"
              >
                {action.source}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onApprove?.(action)}
              className="border border-accent bg-accent px-3 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft motion-safe-only"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => onDismiss?.(action)}
              className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs uppercase text-text-secondary hover:text-primary motion-safe-only"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
