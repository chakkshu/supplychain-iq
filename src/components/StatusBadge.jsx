const STATUS_STYLES = {
  critical: {
    label: 'CRITICAL',
    className: 'border-status-critical bg-status-criticalWash text-status-criticalText',
    dot: 'bg-status-critical',
  },
  warning: {
    label: 'WARNING',
    className: 'border-status-warning bg-status-warningWash text-status-warningText',
    dot: 'bg-status-warning',
  },
  ok: {
    label: 'OK',
    className: 'border-status-ok bg-status-okWash text-status-okText',
    dot: 'bg-status-ok',
  },
  overstock: {
    label: 'OVERSTOCK',
    className: 'border-chart-stock bg-bg-elevated text-text-secondary',
    dot: 'bg-chart-stock',
  },
};

export default function StatusBadge({ status = 'ok' }) {
  const config = STATUS_STYLES[status] ?? STATUS_STYLES.ok;
  return (
    <span className={`inline-flex items-center gap-2 border px-2 py-1 font-mono text-xs font-bold uppercase tracking-wider ${config.className}`}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
