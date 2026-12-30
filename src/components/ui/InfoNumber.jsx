import { formatQuantity } from '../../lib/format.js';

// Monospace numeric display with unit and a hover/focus tooltip explaining its source.
export default function InfoNumber({
  value,
  unit = 'units',
  source = 'Computed from the active dataset.',
  decimals,
  className = 'font-mono',
  prefix = '',
  showInfo = true,
}) {
  const numeric = typeof value === 'number' && Number.isFinite(value);
  let display;
  if (!numeric) {
    display = `${prefix}${value ?? '—'}${unit ? ` ${unit}` : ''}`;
  } else if (unit === '%') {
    display = `${prefix}${value.toFixed(decimals ?? 1)}%`;
  } else if (unit === 'USD') {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: decimals ?? 0,
    });
    display = `${prefix}${formatter.format(value)}`;
  } else if (decimals !== undefined) {
    display = `${prefix}${value.toFixed(decimals)} ${unit}`;
  } else {
    display = `${prefix}${formatQuantity(value, unit)}`;
  }

  return (
    <span
      className={`group relative inline-flex items-baseline gap-1 ${className}`}
      title={source}
      tabIndex={0}
      aria-label={`${display}. Source: ${source}`}
    >
      <span>{display}</span>
      {showInfo && (
        <>
          <span
            aria-hidden="true"
            className="cursor-help font-mono text-[10px] text-text-muted group-hover:text-accent group-focus-within:text-accent"
          >
            ⓘ
          </span>
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-0 z-50 hidden w-64 border border-edge bg-bg-elevated p-2 font-body text-xs normal-case leading-snug text-text-secondary shadow-elevated group-hover:block group-focus-within:block"
          >
            {source}
          </span>
        </>
      )}
    </span>
  );
}
