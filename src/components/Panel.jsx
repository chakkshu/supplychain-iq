export default function Panel({ title, code, actions, children, className = '' }) {
  return (
    <section className={`relative border border-edge bg-surface p-4 rounded-panel ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-accent" />
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-edge pb-3">
          <div className="flex items-baseline gap-3">
            {code && <span className="font-mono text-xs font-medium uppercase text-accent">{code}</span>}
            {title && <h2 className="font-display text-xl font-semibold uppercase tracking-wider text-primary">{title}</h2>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
