export default function Panel({ title, code, subtitle, actions, hazard = false, children, className = '' }) {
  return (
    <section className={`relative border border-edge bg-bg-surface shadow-panel rounded-panel ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-accent" />

      {(title || code || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-edge bg-bg-elevated px-4 py-3">
          <div>
            <div className="flex items-baseline gap-3">
              {code && <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">{code}</span>}
              {title && <h2 className="font-display text-xl font-semibold uppercase tracking-wider text-primary">{title}</h2>}
            </div>
            {subtitle && <p className="mt-1 text-xs text-text-secondary">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}

      {hazard && <div aria-hidden="true" className="h-1 w-full bg-hazard" />}

      <div className="p-4">{children}</div>
    </section>
  );
}
