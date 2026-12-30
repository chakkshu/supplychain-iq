# User Guide

SupplyChain IQ has two primary audiences: **branch managers** who act on replenishment, expiry, and stock-transfer tickets for their store, and **head-office planners** who oversee all 20 branches, validate data and supplier performance, and stress-test the network.

Everything happens in the browser and is session-only: approving or dismissing an action updates the current session totals, but nothing is written to browser storage. Export a CSV from **Reports** to keep a record.

---

## Part 1 — Branch manager walkthrough

### Goal
Find which products in your branch are about to stock out or expire, verify the forecast, and action the recommended tickets.

### Step 1: Open the Control Tower
1. Open the app and start at **Dashboard (Control Tower)** (`/dashboard`). If you want to explore first, the deterministic 20-branch sample data is already active.
2. Read the five KPI cards: **Forecast demand** (`units / 14d`), **Stockout risk** (`%`), **Expiry waste** (`USD`), **Supplier reliability** (`%`), and **Profit protected** (`USD`).
3. Hover or keyboard-focus the `ⓘ` on any number to see how it was calculated. Every number includes a unit and a source tooltip.

### Step 2: Check your branch in the heatmap
1. In the **20-Branch Risk Heatmap**, find your branch cell. Green = `ok`, amber = `warning`, red = `critical`.
2. Tab to the cell (or hover it) to read its risk score source, then click **Risk center →** for details.

### Step 3: Inspect stockout and expiry risks for your branch
1. On **Risk (Risk Center)** (`/risk`), select the **Stockout** tab.
2. Sort or scan the table for your branch. Check **Stockout in** (`days`), **Shortfall** (`units`), and **Severity**. `critical` means within 2 days, `warning` within 5 days.
3. Switch to the **Expiry** tab. Check **Expires in** (`days`), **Days to sell** (`days`), **Unsold** (`units`), and **Waste** (`USD`). If *Days to sell* exceeds *Expires in*, markdown or a transfer is recommended.
4. Click any column header to sort; on a phone, swipe the table horizontally.

### Step 4: Confirm the local demand forecast
1. Open **Forecast** (`/forecast`).
2. Choose your branch and the product you are concerned about using the two selectors.
3. Read the chart: solid history through the last observed day, then the 14-day expected demand line with a shaded lower/upper band (`D+1` … `D+14`).
4. Read the driver sentence below the chart — it explains the festival uplift, weekend effect, and trend contributing to the forecast.

### Step 5: Approve or dismiss your action tickets
1. Go to **Actions (Action Queue)** (`/actions`).
2. Filter by **Pending** to see unhandled tickets, sorted by priority (`critical` first) and then by modeled USD impact.
3. Read each card: ticket code, type badge (**Reorder**, **Transfer**, **Discount**, **Bundle**, **Split**, **Hold**), quantity (`units`), modeled impact (`USD`), and the reason.
4. Click **Approve** for tickets you will execute, or **Dismiss** for ones that do not apply. **Approved impact** and **Total active impact** update immediately.
5. Use the **All / Pending / Approved / Dismissed** filter buttons to review your decisions.

### Step 6: Export your branch ledger (optional)
1. Go to **Reports** (`/reports`) and click **Download CSV ↓**.
2. The file `supplychain-iq-actions.csv` includes every ticket with `id`, `type`, `branch`, `product`, `quantityUnits`, `reason`, `impactValueUSD`, `priority`, and `status`. Filter by `branch` in your spreadsheet to produce a branch-level action list.

---

## Part 2 — Head-office planner walkthrough

### Goal
Validate incoming data, monitor network-wide risk and supplier reliability, run what-if scenarios, and publish an executive impact summary.

### Step 1: Load data
1. **Quick start:** Open **Intake** (`/intake`) → **Upload** → **Load sample data**. The app jumps to the cleaning report and loads 20 branches, 15 products, and 90 days of deterministic history.
2. **Production CSVs:** Drag and drop your four CSV types onto the upload zone or click **Choose files**:
   - **Sales:** `date`, `branch_id`, `product_id`, `units_sold`, `price`
   - **Inventory:** `date`, `branch_id`, `product_id`, `stock_on_hand`, `reorder_level`, `unit_cost`, `expiry_date`
   - **Suppliers:** `po_id`, `supplier`, `product_id`, `branch_id`, `ordered_date`, `expected_date`, `delivered_date`, `qty_ordered`, `qty_received`
   - **Calendar:** `date`, `is_festival`, `festival_name`, `is_holiday`
3. Use ISO dates (`YYYY-MM-DD`). Common alternate headers (e.g. `sku`, `store`, `qty`) are auto-detected. Any file type you do not upload falls back to sample data; the cleaning report states this explicitly.

### Step 2: Verify column mappings
1. Click **02 Map Columns** on the Intake step bar.
2. Select each uploaded file and confirm every expected field is mapped (`AUTO-MATCHED` in green). Override any mismatch using the dropdowns.
3. Click **Run analysis →** to watch the five deterministic stages (cleaning, hidden-demand estimation, forecasting, risk detection, optimization), then **View cleaning results →**.

### Step 3: Audit data quality
On **04 Results**, review the cleaning report counts: **Duplicates removed**, **Missing dates flagged**, **Gap days filled**, **Negative stock clamped**, **Supplier names normalized**, **Censored demand estimated**, and **Censored units added** (`rows` / `days` / `units`). Hover or focus any tile for its exact repair rule. Large gap-day or censored-demand counts signal missing sales records in the source feeds. Click **Open Control Tower →** when satisfied.

### Step 4: Monitor network risk and imbalance
1. On **Dashboard**, scan the **20-Branch Risk Heatmap** and the five top pending critical tickets.
2. On **Risk**, use the **Stockout**, **Expiry**, **Supplier**, and **Imbalance** tabs:
   - **Imbalance** lists surplus and shortage branches per product with **On hand** (`units`), **14d need** (`units`), and **To move** (`units`) — the input for inter-branch transfers.
   - Gauges alongside the tabs summarize stockout risk, expiry share of alerts, supplier reliability, and shortage share.
3. On **Suppliers** (`/suppliers`), review the scorecard: **On-time rate** (`%`), **Fill rate** (`%`), **Avg delay** (`days`), **Delay σ** (`days`), and **Reliability score** (`%`). Low-reliability vendors drive the **Hold** / longer-lead-time recommendations.

### Step 5: Stress-test with the What-If Simulator
1. Open **Simulator** (`/simulator`). Five sliders are always available on the left:
   - **Festival change** (`%`, −50 to +100): demand uplift/drop on festival days
   - **Supplier delay** (`days`, 0 to 14): delivery shift and reliability penalty
   - **Price change** (`%`, −30 to +50): selling-price change affecting margin
   - **Rainfall impact** (`%`, −50 to +50): weather-driven demand adjustment
   - **Promotion intensity** (`%`, 0 to +100): promotional demand and cost effect
2. On the right, watch **Live stockout gauge** (with baseline `%` and `pp` delta), the branch impact chart, **Profit comparison** (USD), and **Changed actions** (New / Changed / Removed with unit and USD deltas).
3. Reset all levers to zero to return to the baseline; the Control Tower banner shows when a scenario is active.

### Step 6: Approve network actions and export the executive report
1. On **Actions**, review critical tickets across branches and approve or dismiss them. Revisit **Simulator** if you want to see how a supplier delay or festival spike changes the queue.
2. On **Reports**, check **Profit protected** (`USD`), **Waste avoided** (`USD`), **Service level** (`%`), the **Action ledger status** counts (`approved` / `pending` / `dismissed`), **Approved impact** (`USD`), **Baseline 14d profit** (`USD`), whether a scenario is active, and the **Data-quality audit**.
3. Click **Download CSV ↓** to share `supplychain-iq-actions.csv` with branch managers and finance.

---

## Tips

- **Every number has a source.** Hover or focus the `ⓘ` marker (or a table column header) for the calculation; see `METRIC_SOURCES` in `src/lib/derive.js`.
- **Mobile and keyboard:** Below 768px the sidebar becomes a bottom navigation bar; tables scroll horizontally. Tab order and focus rings are visible throughout, and animations respect `prefers-reduced-motion`.
- **Session-only state:** Refreshing the page restores the active dataset (sample on first load) with pending actions and a zeroed scenario. Export a CSV before closing the tab to preserve approvals.
