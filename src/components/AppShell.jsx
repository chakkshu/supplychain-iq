import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useInventory } from '../state/InventoryContext.jsx';
import { formatQuantity } from '../lib/format.js';
import BranchSelector from './BranchSelector.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Control Room', code: '01' },
  { to: '/forecast', label: 'Demand Forecast', code: '02' },
  { to: '/branches', label: 'Branch Network', code: '03' },
  { to: '/reorder', label: 'Reorder & CSV', code: '04' },
];

export default function AppShell() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const { branches, skus, chainSummary } = useInventory();

  const transition = reducedMotion ? { duration: 0 } : { duration: 0.2 };
  const initial = reducedMotion ? false : { opacity: 0, y: 6 };
  const animate = { opacity: 1, y: 0 };

  return (
    <div className="min-h-screen bg-bg-base bg-blueprint bg-blueprint">
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <aside className="border-b border-edge bg-bg-surface lg:min-h-screen lg:w-64 lg:border-r lg:border-b-0">
          <div className="border-b border-edge p-4">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">SCIQ / OPS-20</div>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase leading-none tracking-wide text-primary">
              SupplyChain IQ
            </h1>
            <p className="mt-2 text-xs text-text-secondary">Inventory decision console</p>
          </div>

          <nav aria-label="Main navigation" className="p-2">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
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

          <div className="border-t border-edge p-4 font-mono text-xs text-text-muted">
            <div>{formatQuantity(branches.length, 'branches')}</div>
            <div>{formatQuantity(skus.length, 'SKUs')}</div>
            <div className="mt-2 text-status-criticalText">
              {formatQuantity(chainSummary.critical, 'critical SKUs')}
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-edge bg-bg-surface px-6 py-4">
            <BranchSelector />
            <div className="flex items-center gap-3 font-mono text-xs uppercase text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-status-ok" aria-hidden="true" />
              <span>Browser simulation / in-browser forecast</span>
            </div>
          </header>

          <main className="flex-1 p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={initial}
                animate={animate}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={transition}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
