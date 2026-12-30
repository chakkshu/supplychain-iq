# SupplyChain IQ

An industrial control-room inventory decision console for a 20-branch supermarket chain. SupplyChain IQ runs entirely in the browser: upload CSVs (or load a deterministic sample dataset), and the app cleans the data, estimates hidden demand, forecasts 14-day sales, scores risks, and generates prioritized decision tickets — with no backend and no browser storage.

## Key features

- **Four-file CSV intake** with fuzzy header detection, configurable column mapping, and a transparent cleaning report (duplicates, date gaps, negative stock, supplier name normalization, censored demand).
- **14-day demand forecasting** using Holt-Winters weekly seasonality with a seasonal-naive fallback, festival uplift, and prediction bands, plus plain-language driver explanations.
- **Risk center** covering stockout timing and shortfall, expiry waste, supplier reliability and delay probability, and branch-level stock imbalance.
- **Optimizer action queue** producing six ticket types — Reorder, Transfer, Discount, Bundle, Split, and Hold — with modeled USD impact. Approve or dismiss tickets and see impact totals update live.
- **What-if simulator** with five scenario levers (festival change, supplier delay, price change, rainfall impact, promotion intensity), a live stockout gauge, profit comparison, and changed-action diff.
- **Supplier scorecards, branch heatmap, and executive reports** with one-click CSV export of the decision ledger.
- **Every number carries a unit and a source tooltip** (`ⓘ`), responsive layouts down to mobile, keyboard navigation, visible focus rings, and `prefers-reduced-motion` support.

## Screenshots

> Placeholder — add screenshots to `docs/screenshots/` and link them below.

| Screen | Image |
| --- | --- |
| Landing / Control Tower | `docs/screenshots/control-tower.png` *(coming soon)* |
| Data Intake & Cleaning Report | `docs/screenshots/intake.png` *(coming soon)* |
| Forecast Explorer | `docs/screenshots/forecast.png` *(coming soon)* |
| Risk Center | `docs/screenshots/risk.png` *(coming soon)* |
| Action Queue | `docs/screenshots/actions.png` *(coming soon)* |
| What-If Simulator | `docs/screenshots/simulator.png` *(coming soon)* |

## Setup

### Prerequisites

- **Node.js 20 or newer** (LTS recommended) and npm 10+
- A modern browser (Chrome, Edge, Firefox, or Safari)

### Install and run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite (by default `http://localhost:5173/supplychain-iq/`). The app immediately loads a deterministic sample dataset for 20 branches, 15 products, and 90 days of history — no account, API key, or server required.

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server with hot module replacement |
| `npm run build` | Produce the optimized static site in `dist/` |
| `npm test` | Run all Vitest unit, component, and end-to-end data-flow tests |
| `npm run lint` | Run ESLint (React + Hooks rules) and `scripts/check-rules.js` (forbids browser storage and hardcoded hex colors outside `src/theme/tokens.js`) |
| `npm run preview` | Serve the production `dist/` build locally for verification |

## Folder structure

```text
supplychain-iq/
├── .github/workflows/deploy.yml   # GitHub Pages build + deploy workflow
├── docs/
│   ├── ARCHITECTURE.md            # Six-stage pipeline and module map
│   └── USER_GUIDE.md              # Branch manager & head-office planner walkthroughs
├── scripts/
│   └── check-rules.js             # Storage / hex-color guard
├── src/
│   ├── components/
│   │   ├── layout/                # AppShell, Sidebar, TopBar, StatusBar
│   │   └── ui/                    # KPICard, Panel, ActionCard, DataTable, RadialGauge, ...
│   ├── data/                      # Deterministic sample dataset generator
│   ├── lib/                       # Pure, React-free pipeline and math modules
│   ├── pages/                     # Landing, Intake, ControlTower, Forecast, RiskCenter,
│   │                              # ActionQueue, Simulator, Suppliers, Reports
│   ├── store/AppContext.jsx       # React context: dataset, reports, actions, scenario
│   ├── theme/tokens.js            # Single source of truth for colors, fonts, spacing
│   ├── __tests__/                 # Route smoke tests and end-to-end data-flow test
│   └── routes.jsx                 # Route table and navigation
├── eslint.config.js
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js                 # base: '/supplychain-iq/'
└── vitest.config.js               # jsdom test environment
```

## How to use

### 1. Load sample data

Open **Intake** in the sidebar and click **Load sample data**, or simply start the app — the sample dataset is active on first load. The **Cleaning report** step shows exactly what was repaired (duplicate rows removed, gap days filled, censored demand estimated, and so on). Click **Open Control Tower →** to explore the results.

### 2. Upload your own CSVs

On **Intake → Upload**, drag and drop CSV files or click **Choose files**. File types are auto-detected from their headers, and you can override any column mapping in **Map Columns** before clicking **Run analysis →**. Any file type you omit falls back to the corresponding sample data (clearly noted in the cleaning report source).

Required canonical columns per file type:

| File type | Required columns |
| --- | --- |
| **Sales** | `date`, `branch_id`, `product_id`, `units_sold`, `price` |
| **Inventory** | `date`, `branch_id`, `product_id`, `stock_on_hand`, `reorder_level`, `unit_cost`, `expiry_date` |
| **Suppliers** | `po_id`, `supplier`, `product_id`, `branch_id`, `ordered_date`, `expected_date`, `delivered_date`, `qty_ordered`, `qty_received` |
| **Calendar** | `date`, `is_festival`, `festival_name`, `is_holiday` |

Common header aliases (for example `sku` for `product_id`, `store` for `branch_id`, `qty` for `units_sold`) are matched automatically with fuzzy scoring; see `src/lib/schema.js` for the full alias list. Dates should use ISO format (`YYYY-MM-DD`).

### 3. Approve actions

Go to **Actions** to review prioritized decision tickets. Each card shows the action type, branch/product, quantity in units, modeled USD impact, and priority. Click **Approve** to accept a ticket or **Dismiss** to reject it — **Approved impact**, **Total active impact**, and the **Reports** ledger update immediately in React context (nothing is persisted across reloads). Filter by **All / Pending / Approved / Dismissed**, then export the full ledger from **Reports → Download CSV ↓**.

For step-by-step role-based walkthroughs, see [docs/USER_GUIDE.md](docs/USER_GUIDE.md). For the pipeline internals, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deployment

The app is a static single-page application and deploys automatically to **GitHub Pages** via `.github/workflows/deploy.yml` on every push to `main`:

1. The workflow checks out the repo, sets up Node 20, runs `npm ci` and `npm run build`, and uploads `dist/` as a Pages artifact.
2. `actions/deploy-pages` publishes the artifact to the Pages environment.
3. `vite.config.js` uses `base: '/supplychain-iq/'`, and `BrowserRouter` uses `basename={import.meta.env.BASE_URL}`, so assets and in-app routes resolve under the repository subpath.

**Required GitHub setting:** **Settings → Pages → Build and deployment → Source: GitHub Actions**.

To preview the production build locally before pushing, run `npm run build` followed by `npm run preview`.

> Note: GitHub Pages serves `index.html` for the site root but does not provide SPA fallback for deep links. Enter via the root URL `/supplychain-iq/` and navigate within the app, or add a custom `404.html` SPA redirect if direct deep-link access is needed.

## License

Placeholder — add a `LICENSE` file (for example MIT) and state the license terms here before publishing.
