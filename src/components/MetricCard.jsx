const TONE_CLASS = {
  default: 'border-edge text-text-primary',
  accent: 'border-accent text-accent',
  ok: 'border-status-ok text-status-okText',
  warning: 'border-status-warning text-status-warningText',
  critical: 'border-status-critical text-status-criticalText',
};

export default function MetricCard({ label, value, caption, tone = 'default', code }) {
  return (
    <div className={`relative border-l-2 bg-bg-elevated p-4 ${TONE_CLASS[tone] ?? TONE_CLASS.default}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm font-semibold uppercase tracking-widest text-text-secondary">
          {label}
        </span>
        {code && <span className="font-mono text-xs text-text-muted">{code}</span>}
      </div>
      <div className="mt-2 font-mono text-2xl font-bold text-text-primary">{value}</div>
      {caption && <p className="mt-1 text-xs text-text-muted">{caption}</p>}
    </div>
  );
}
