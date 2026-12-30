// Pure data-shaping and summarization for the SupplyChain IQ UI. No React imports.

import { addDays, parseIsoDate } from './cleaning.js';
import { forecastSeries } from './forecast.js';
import { mean } from './forecasting.js';
import { detectImbalance, predictDelayProbability, scoreSupplier } from './risk.js';

const HORIZON = 14;
const DAY_MS = 86400000;

export const METRIC_SOURCES = {
  forecastDemand: 'Sum of expected demand over the next 14 days across all branch-product series (Holt-Winters with seasonal-naive fallback).',
  stockoutRisk: 'Share of branch-product series where cumulative forecast demand exceeds on-hand stock within 14 days (detectStockoutRisk).',
  expiryWaste: 'Unsold units before expiry multiplied by unit cost, summed over the latest inventory batch per branch-product (detectExpiryRisk).',
  supplierReliability: 'Mean weighted reliability score (on-time rate, fill rate, delay average and variation) across canonical suppliers (scoreSupplier).',
  profitProtected: 'Sum of positive modeled impacts from pending and approved optimizer actions, in USD.',
  approvedImpact: 'Sum of positive modeled impacts from approved actions only, in USD.',
  wasteAvoided: 'Portion of modelled expiry waste recovered by Discount and Bundle actions (capped at total expiry waste), in USD.',
  serviceLevel: '100% minus the share of branch-product series projected to stock out within 14 days.',
  onHand: 'Latest cleaned inventory snapshot stock_on_hand for the branch-product pair.',
  daysToStockout: 'First forecast day where cumulative demand exceeds available stock (detectStockoutRisk).',
  shortfallUnits: 'Cumulative demand minus available stock on the projected stockout day.',
  daysToExpiry: 'Calendar days between the analysis date and the inventory batch expiry date.',
  daysToSell: 'Forecast days needed to sell the entire batch at expected daily demand.',
  unsoldUnits: 'Batch quantity minus forecast demand before the expiry date.',
  wasteValue: 'Unsold units multiplied by batch unit cost, in USD.',
  onTimeRate: 'Share of purchase orders delivered on or before the expected date, after supplier name normalization.',
  fillRate: 'Total quantity received divided by total quantity ordered across purchase orders.',
  averageDelayDays: 'Mean positive delay in days between expected and delivered date.',
  delayStdDev: 'Standard deviation of delivery delays in days.',
  reliabilityScore: 'Weighted 0-100 score from on-time rate (50%), fill rate (35%), and delay timeliness/consistency (15%).',
  need14Days: 'Average projected 14-day demand used to compare each branch stock position.',
  unitsToMove: 'Absolute difference between branch stock and 14-day forecast need.',
  impactValue: 'Modeled financial impact of the action in USD, computed by generateActions.',
  quantity: 'Recommended action quantity in units, including safety stock where applicable.',
  branchRiskScore: 'Composite 0-100 branch exposure score from critical/warning stockouts and branch stockout share.',
  profitDelta: 'Scenario profit minus baseline 14-day expected gross margin less waste and transfer cost, in USD.',
  stockoutProbabilityDelta: 'Scenario stockout share minus baseline stockout share, in percentage points.',
};

function round1(value) {
  return Number(Number(value || 0).toFixed(1));
}

function keyOf(branch, product) {
  return `${branch}|${product}`;
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function daysBetween(fromIso, toIso) {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) return null;
  return Math.round(
    (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / DAY_MS
  );
}

export function normalizeUploadedRows(rows = [], mapping = {}) {
  return rows.map((row) => {
    const next = {};
    Object.entries(mapping).forEach(([canonical, header]) => {
      if (header && row[header] !== undefined) next[canonical] = row[header];
    });
    return next;
  });
}

export function buildDerivedInputs(dataset = {}, cleaned = { rows: {} }) {
  const salesRows = (cleaned.rows?.sales ?? []).filter((row) => parseIsoDate(row.date) && row.branch_id && row.product_id);
  const inventoryRows = (cleaned.rows?.inventory ?? []).filter((row) => parseIsoDate(row.date) && row.branch_id && row.product_id);
  const supplierOrders = cleaned.rows?.suppliers ?? [];
  const calendarRows = cleaned.rows?.calendar ?? dataset.calendar ?? [];
  const weatherRows = dataset.weather ?? [];
  const productMeta = new Map((dataset.products ?? []).map((item) => [item.product_id, item]));
  const branches = dataset.branches ?? [];

  const salesByKey = new Map();
  const allDates = new Set();
  salesRows.forEach((row) => {
    const key = keyOf(row.branch_id, row.product_id);
    if (!salesByKey.has(key)) salesByKey.set(key, new Map());
    const byDate = salesByKey.get(key);
    const units = Math.max(0, asNumber(row.units_sold));
    const price = asNumber(row.price, NaN);
    const existing = byDate.get(row.date) ?? { units: 0, prices: [] };
    existing.units += units;
    if (Number.isFinite(price) && price > 0) existing.prices.push(price);
    byDate.set(row.date, existing);
    allDates.add(row.date);
  });
  inventoryRows.forEach((row) => allDates.add(row.date));

  const sortedDates = [...allDates].sort();
  const lastDate = sortedDates[sortedDates.length - 1] ?? dataset.startDate ?? '2026-01-01';
  const startDate = sortedDates[0] ?? lastDate;

  const latestInventory = new Map();
  inventoryRows.forEach((row) => {
    const key = keyOf(row.branch_id, row.product_id);
    const previous = latestInventory.get(key);
    if (!previous || row.date >= previous.date) latestInventory.set(key, row);
  });

  const calendarByDate = new Map(calendarRows.map((row) => [row.date, row]));
  const weatherByDate = new Map(weatherRows.map((row) => [row.date, row]));
  const festivalDates = new Set(
    calendarRows.filter((row) => Number(row.is_festival) > 0).map((row) => row.date)
  );

  const leadTimes = new Map();
  const leadTimeCounts = new Map();
  supplierOrders.forEach((order) => {
    const days = daysBetween(order.ordered_date, order.expected_date);
    if (days === null || days < 0 || days > 60) return;
    const key = keyOf(order.branch_id, order.product_id);
    leadTimes.set(key, (leadTimes.get(key) ?? 0) + days);
    leadTimeCounts.set(key, (leadTimeCounts.get(key) ?? 0) + 1);
  });
  leadTimes.forEach((sum, key) => leadTimes.set(key, Math.max(1, Math.min(14, Math.round(sum / leadTimeCounts.get(key))))));

  const forecastEntries = [];
  const stock = {};
  const batches = [];
  let priceSum = 0;
  let priceCount = 0;
  let costSum = 0;
  let costCount = 0;

  salesByKey.forEach((byDate, key) => {
    const [branch, product] = key.split('|');
    const dates = [...byDate.keys()].sort();
    const history = dates.map((date) => byDate.get(date).units);
    const prices = [];
    byDate.forEach((value) => prices.push(...value.prices));
    const avgPrice = prices.length > 0 ? mean(prices) : (productMeta.get(product)?.price ?? 40);
    const inv = latestInventory.get(key);
    const unitCost = asNumber(inv?.unit_cost, productMeta.get(product)?.unitCost ?? 20);
    const leadTimeDays = leadTimes.get(key) ?? 3;
    const points = forecastSeries(history, HORIZON, {
      startDate: dates[0],
      festivalDates,
      futureStartDate: addDays(lastDate, 1),
    });

    priceSum += avgPrice;
    priceCount += 1;
    costSum += unitCost;
    costCount += 1;

    forecastEntries.push({
      branch,
      product,
      series: points.map((point) => point.expected),
      lower: points.map((point) => point.lower),
      upper: points.map((point) => point.upper),
      drivers: points[0]?.drivers ?? { festivalUplift: 0, weekendEffect: 0, trend: 0 },
      history,
      historyDates: dates,
      unitCost: round1(unitCost),
      price: round1(avgPrice),
      leadTimeDays,
    });

    const onHand = Math.max(0, asNumber(inv?.stock_on_hand));
    if (!stock[branch]) stock[branch] = {};
    stock[branch][product] = onHand;
    const shelfLife = productMeta.get(product)?.shelfLifeDays ?? 14;
    batches.push({
      branch,
      product,
      quantity: onHand,
      expiryDate: parseIsoDate(inv?.expiry_date) ? inv.expiry_date : addDays(lastDate, shelfLife),
      unitCost: round1(unitCost),
    });
  });

  const deliveries = {};
  supplierOrders.forEach((order) => {
    const day = daysBetween(lastDate, order.expected_date);
    if (day === null || day < 1 || day > HORIZON) return;
    const key = keyOf(order.branch_id, order.product_id);
    if (!deliveries[key]) deliveries[key] = { day, qty: 0 };
    deliveries[key].qty += Math.max(0, asNumber(order.qty_ordered) - asNumber(order.qty_received));
  });

  const ordersBySupplier = new Map();
  const supplierLeadDays = new Map();
  supplierOrders.forEach((order) => {
    const name = String(order.supplier ?? '').trim();
    if (!name) return;
    if (!ordersBySupplier.has(name)) ordersBySupplier.set(name, []);
    ordersBySupplier.get(name).push(order);
    const days = daysBetween(order.ordered_date, order.expected_date);
    if (days !== null && days >= 0 && days <= 60) {
      supplierLeadDays.set(name, (supplierLeadDays.get(name) ?? 0) + days);
    }
  });

  const supplierRiskList = [];
  const suppliers = [];
  ordersBySupplier.forEach((orders, supplier) => {
    const score = scoreSupplier(orders);
    supplierRiskList.push({ supplier, ...score });
    const avgLead = supplierLeadDays.has(supplier)
      ? Math.max(1, Math.round(supplierLeadDays.get(supplier) / orders.length))
      : 3;
    suppliers.push({
      supplier,
      reliabilityScore: score.reliabilityScore,
      leadTimeDays: avgLead,
      delayProbability: predictDelayProbability(score),
      orderCount: score.orderCount,
    });
  });
  supplierRiskList.sort((a, b) => b.reliabilityScore - a.reliabilityScore);
  suppliers.sort((a, b) => b.reliabilityScore - a.reliabilityScore);

  const futureCalendar = Array.from({ length: HORIZON }, (_, index) => {
    const date = addDays(lastDate, index + 1);
    return calendarByDate.get(date) ?? { date, is_festival: 0, is_holiday: 0 };
  });
  const futureWeather = Array.from({ length: HORIZON }, (_, index) => {
    const date = addDays(lastDate, index + 1);
    return weatherByDate.get(date) ?? { date, rainfall_mm: 0, temperature_c: 24 };
  });

  const costs = {
    unitCost: round1(costCount > 0 ? costSum / costCount : 20),
    price: round1(priceCount > 0 ? priceSum / priceCount : 40),
    transferCostPerUnit: 2,
    orderCostPerOrder: 25,
    holdingCostPerUnit: 0.4,
    holdBenefitPerUnit: 1,
    discountLiftFactor: 1.5,
  };

  return {
    baseInputs: {
      forecasts: forecastEntries,
      stock,
      calendar: futureCalendar,
      weather: futureWeather,
      suppliers,
      supplierOrders,
      risks: { expiry: batches, suppliers: supplierRiskList },
      deliveries,
      today: lastDate,
      costs,
    },
    meta: {
      branches,
      products: dataset.products ?? [],
      startDate,
      lastDate,
      historyDays: sortedDates.length,
      forecastEntries,
      supplierRiskList,
      stock,
    },
  };
}

export function summarize(baseline = {}, meta = {}, actionStates = {}) {
  const forecasts = baseline.forecasts ?? [];
  const stockouts = baseline.risks?.stockouts ?? [];
  const expiry = baseline.risks?.expiry ?? [];
  const supplierScores = baseline.risks?.suppliers ?? [];
  const actions = baseline.actions ?? [];

  const forecastDemand = round1(
    forecasts.reduce((sum, entry) => sum + entry.series.reduce((s, value) => s + value, 0), 0)
  );
  const atRiskCount = stockouts.filter((row) => row.atRisk).length;
  const stockoutRiskPct = stockouts.length > 0 ? round1((atRiskCount / stockouts.length) * 100) : 0;
  const expiryWaste = round1(expiry.reduce((sum, row) => sum + row.wasteValue, 0));
  const supplierReliability = supplierScores.length > 0
    ? round1(supplierScores.reduce((sum, row) => sum + row.reliabilityScore, 0) / supplierScores.length)
    : 0;

  const actionView = actions.map((action) => {
    const status = actionStates[action.id] ?? 'pending';
    return {
      ...action,
      status,
      ticketCode: action.id,
      title: `${action.type} · ${action.branch} / ${action.product}`,
      detail: action.reason,
      impact: action.impactValue,
      impactUnit: 'USD',
      quantity: action.quantity,
    };
  });

  const activeImpact = actionView
    .filter((action) => action.status !== 'dismissed')
    .reduce((sum, action) => sum + Math.max(0, action.impactValue), 0);
  const approvedImpact = actionView
    .filter((action) => action.status === 'approved')
    .reduce((sum, action) => sum + Math.max(0, action.impactValue), 0);
  const promotionalImpact = actionView
    .filter((action) => action.status !== 'dismissed' && (action.type === 'Discount' || action.type === 'Bundle'))
    .reduce((sum, action) => sum + Math.max(0, action.impactValue), 0);

  const kpis = [
    {
      key: 'forecastDemand',
      label: 'Forecast demand',
      value: forecastDemand,
      unit: 'units / 14d',
      tone: 'accent',
      source: METRIC_SOURCES.forecastDemand,
    },
    {
      key: 'stockoutRisk',
      label: 'Stockout risk',
      value: stockoutRiskPct,
      unit: '%',
      tone: stockoutRiskPct >= 40 ? 'critical' : stockoutRiskPct >= 15 ? 'warning' : 'ok',
      source: METRIC_SOURCES.stockoutRisk,
    },
    {
      key: 'expiryWaste',
      label: 'Expiry waste',
      value: expiryWaste,
      unit: 'USD',
      tone: expiryWaste > 0 ? 'warning' : 'ok',
      source: METRIC_SOURCES.expiryWaste,
    },
    {
      key: 'supplierReliability',
      label: 'Supplier reliability',
      value: supplierReliability,
      unit: '%',
      tone: supplierReliability >= 75 ? 'ok' : supplierReliability >= 50 ? 'warning' : 'critical',
      source: METRIC_SOURCES.supplierReliability,
    },
    {
      key: 'profitProtected',
      label: 'Profit protected',
      value: round1(activeImpact),
      unit: 'USD',
      tone: 'ok',
      source: METRIC_SOURCES.profitProtected,
    },
  ];

  const stockoutByKey = new Map(stockouts.map((row) => [keyOf(row.branch, row.product), row]));
  const expiryByKey = new Map(expiry.map((row) => [keyOf(row.branch, row.product), row]));

  const branchHeatmap = (meta.branches ?? []).map((branch, index) => {
    const entries = forecasts.filter((entry) => entry.branch === branch);
    const criticalCount = entries.filter((entry) => stockoutByKey.get(keyOf(branch, entry.product))?.severity === 'critical').length;
    const warningCount = entries.filter((entry) => stockoutByKey.get(keyOf(branch, entry.product))?.severity === 'warning').length;
    const atRisk = criticalCount + warningCount;
    const riskScore = entries.length > 0
      ? Math.min(100, Math.round((atRisk / entries.length) * 70 + (criticalCount / entries.length) * 30))
      : 0;
    const waste = round1(
      entries.reduce((sum, entry) => sum + (expiryByKey.get(keyOf(branch, entry.product))?.wasteValue ?? 0), 0)
    );
    return {
      id: branch,
      code: `B${String(index + 1).padStart(2, '0')}`,
      branch,
      riskScore,
      atRisk,
      criticalCount,
      totalSkus: entries.length,
      waste,
      severity: riskScore >= 60 ? 'critical' : riskScore >= 30 ? 'warning' : 'ok',
    };
  });

  const severityRank = { critical: 0, warning: 1, routine: 2, ok: 3 };
  const stockoutRows = stockouts
    .filter((row) => row.atRisk)
    .map((row) => ({ ...row, id: keyOf(row.branch, row.product) }))
    .sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9) || a.daysToStockout - b.daysToStockout);
  const expiryRows = expiry
    .filter((row) => row.atRisk)
    .map((row) => ({ ...row, id: keyOf(row.branch, row.product) }))
    .sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9) || b.wasteValue - a.wasteValue);
  const supplierRows = [...supplierScores].sort((a, b) => b.reliabilityScore - a.reliabilityScore);

  const imbalanceRows = [];
  (meta.products ?? []).forEach((product) => {
    const id = product.product_id;
    const productEntries = forecasts.filter((entry) => entry.product === id);
    const avgSeries = Array.from({ length: HORIZON }, (_, index) =>
      productEntries.length > 0
        ? mean(productEntries.map((entry) => entry.series[index] ?? 0))
        : 0
    );
    const branchStock = {};
    productEntries.forEach((entry) => {
      branchStock[entry.branch] = meta.stock?.[entry.branch]?.[id] ?? 0;
    });
    const imbalance = detectImbalance(branchStock, { forecast14: avgSeries });
    imbalance.surplusBranches.forEach((item) => {
      imbalanceRows.push({
        id: `${id}|${item.branch}`,
        product: id,
        branch: item.branch,
        type: 'Surplus',
        unitsToMove: item.unitsToMove,
        need14Days: imbalance.need14Days,
        stock: branchStock[item.branch] ?? 0,
        severity: 'warning',
      });
    });
    imbalance.shortageBranches.forEach((item) => {
      imbalanceRows.push({
        id: `${id}|${item.branch}`,
        product: id,
        branch: item.branch,
        type: 'Shortage',
        unitsToMove: item.unitsToMove,
        need14Days: imbalance.need14Days,
        stock: branchStock[item.branch] ?? 0,
        severity: 'critical',
      });
    });
  });
  imbalanceRows.sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9) || b.unitsToMove - a.unitsToMove);

  return {
    kpis,
    actionView,
    activeImpact: round1(activeImpact),
    approvedImpact: round1(approvedImpact),
    wasteAvoided: round1(Math.min(expiryWaste, promotionalImpact)),
    serviceLevel: round1(Math.max(0, 100 - stockoutRiskPct)),
    branchHeatmap,
    stockoutRows,
    expiryRows,
    supplierRows,
    imbalanceRows,
  };
}

export function diffActions(baselineActions = [], scenarioActions = []) {
  const keyOfAction = (action) => `${action.type}|${action.branch}|${action.product}`;
  const baseMap = new Map(baselineActions.map((action) => [keyOfAction(action), action]));
  const nextMap = new Map(scenarioActions.map((action) => [keyOfAction(action), action]));
  const changes = [];
  nextMap.forEach((action, key) => {
    const base = baseMap.get(key);
    if (!base) {
      changes.push({ ...action, change: 'New', deltaQuantity: action.quantity, deltaImpact: action.impactValue });
    } else if (Math.abs(base.quantity - action.quantity) > 0.05 || Math.abs(base.impactValue - action.impactValue) > 0.05) {
      changes.push({
        ...action,
        change: 'Changed',
        baselineQuantity: base.quantity,
        baselineImpact: base.impactValue,
        deltaQuantity: round1(action.quantity - base.quantity),
        deltaImpact: round1(action.impactValue - base.impactValue),
      });
    }
  });
  baseMap.forEach((action, key) => {
    if (!nextMap.has(key)) {
      changes.push({ ...action, change: 'Removed', deltaQuantity: -action.quantity, deltaImpact: -action.impactValue });
    }
  });
  return changes.sort((a, b) => Math.abs(b.deltaImpact) - Math.abs(a.deltaImpact));
}

export default { buildDerivedInputs, normalizeUploadedRows, summarize, diffActions, METRIC_SOURCES };
