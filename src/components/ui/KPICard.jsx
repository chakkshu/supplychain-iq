import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const TONE_CLASS = {
  default: 'border-edge',
  accent: 'border-accent',
  ok: 'border-status-ok',
  warning: 'border-status-warning',
  critical: 'border-status-critical',
};

const SPARK_STROKE = {
  default: 'stroke-chart-stock',
  accent: 'stroke-accent',
  ok: 'stroke-status-ok',
  warning: 'stroke-status-warning',
  critical: 'stroke-status-critical',
};

const numberFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

function easeOutCubic(progress) {
  return 1 - (1 - progress) ** 3;
}

function buildSparklinePoints(values = []) {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 26 - ((value - min) / range) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function KPICard({ label, value = 0, unit = 'units', delta, tone = 'default', sparkline, source }) {
  const reducedMotion = useReducedMotion();
  const numericValue = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [animatedValue, setAnimatedValue] = useState(numericValue ?? 0);

  useEffect(() => {
    if (numericValue === null || reducedMotion) {
      setAnimatedValue(numericValue ?? 0);
      return undefined;
    }
    let frame;
    const duration = 700;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setAnimatedValue(numericValue * easeOutCubic(progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [numericValue, reducedMotion]);

  const displayValue = numericValue === null
    ? String(value)
    : `${numberFormatter.format(reducedMotion ? numericValue : animatedValue)} ${unit}`;

  let deltaClass = 'text-text-muted';
  let deltaText = null;
  if (typeof delta === 'number' && Number.isFinite(delta)) {
    deltaText = `${delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '→ '}${numberFormatter.format(delta)}%`;
    deltaClass = delta > 0 ? 'text-status-okText' : delta < 0 ? 'text-status-criticalText' : 'text-text-muted';
  } else if (typeof delta === 'string' && delta.trim()) {
    deltaText = delta;
    deltaClass = delta.trim().startsWith('-')
      ? 'text-status-criticalText'
      : 'text-status-okText';
  }

  return (
    <article className={`relative border-l-2 bg-bg-surface p-4 shadow-panel ${TONE_CLASS[tone] ?? TONE_CLASS.default}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px h-2 w-2 border-t-2 border-r-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-accent" />

      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-text-secondary" title={source}>
          {label}
          {source && <span aria-hidden="true" className="ml-1 cursor-help font-mono text-[10px] text-text-muted">ⓘ</span>}
        </h3>
        {deltaText && <span className={`font-mono text-xs font-bold ${deltaClass}`}>{deltaText}</span>}
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p
          className="group relative inline-flex cursor-help items-baseline gap-1 font-mono text-3xl font-bold leading-none text-text-primary"
          title={source}
          tabIndex={0}
          aria-label={`${displayValue}. Source: ${source ?? label}`}
        >
          <span>{displayValue}</span>
          {source && (
            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-0 z-50 hidden w-64 border border-edge bg-bg-elevated p-2 font-body text-xs font-normal normal-case leading-snug text-text-secondary shadow-elevated group-hover:block group-focus-within:block"
            >
              {source}
            </span>
          )}
        </p>
        {Array.isArray(sparkline) && sparkline.length > 1 && (
          <svg
            viewBox="0 0 100 28"
            preserveAspectRatio="none"
            className={`h-7 w-20 ${SPARK_STROKE[tone] ?? SPARK_STROKE.default}`}
            aria-hidden="true"
          >
            <polyline points={buildSparklinePoints(sparkline)} fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </article>
  );
}
