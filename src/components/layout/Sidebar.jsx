import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { code: '01', label: 'Control Tower', to: '/control-tower' },
  { code: '02', label: 'Data Intake', to: '/data-intake' },
  { code: '03', label: 'Forecast', to: '/forecast' },
  { code: '04', label: 'Risk Center', to: '/risk-center' },
  { code: '05', label: 'Action Queue', to: '/action-queue' },
  { code: '06', label: 'Simulator', to: '/simulator' },
  { code: '07', label: 'Suppliers', to: '/suppliers' },
  { code: '08', label: 'Reports', to: '/reports' },
];

export default function Sidebar() {
  return (
    <>
      <aside className="hidden w-60 shrink-0 flex-col border-r border-edge bg-bg-surface md:flex">
        <div className="border-b border-edge px-4 py-3 font-mono text-xs uppercase tracking-widest text-text-muted">
          Operations modules
        </div>
        <nav aria-label="Desktop navigation" className="flex-1 p-2">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 border-l-2 px-3 py-3 font-display text-base font-semibold uppercase tracking-wider motion-safe-only ${
                      isActive
                        ? 'border-accent bg-bg-elevated text-primary'
                        : 'border-transparent text-text-secondary hover:bg-bg-elevated hover:text-primary'
                    }`
                  }
                >
                  <span className="font-mono text-xs text-accent">{item.code}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t border-edge bg-bg-surface md:hidden"
      >
        <ul className="flex min-w-full items-stretch">
          {NAV_ITEMS.map((item) => (
            <li key={item.to} className="min-w-max flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 border-t-2 px-3 py-2 font-display text-xs font-semibold uppercase tracking-wider motion-safe-only ${
                    isActive
                      ? 'border-accent bg-bg-elevated text-primary'
                      : 'border-transparent text-text-secondary'
                  }`
                }
              >
                <span className="font-mono text-xs text-accent">{item.code}</span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
