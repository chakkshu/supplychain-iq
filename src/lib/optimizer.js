// Pure action-generation engine for SupplyChain IQ. No React imports.

import { detectImbalance, detectStockoutRisk, predictDelayProbability } from './risk.js';

const DEFAULT_COSTS = {
  unitCost: 20,
  price: 36,
  transferCostPerUnit: 2,
  orderCostPerOrder: 25,
  holdingCostPerUnit: 0.4,
  holdBenefitPerUnit: 1,
  discountLiftFactor: 1.5,
};

const PRIORITY_ORDER = { critical: 0, warning: 1, routine: 2 };

function round1(value) {
  return Number(Number(value || 0).toFixed(1));
}

function keyOf(branch, product) {
  return `${branch}|${product}`;
}

function demandSeries(value, horizon = 14) {
  if (Array.isArray(value)) {
    return value.map((point) =>
      Math.max(0, Number(typeof point === 'number' ? point : (point?.expected ?? point?.predicted ?? 0)) || 0)
    );
  }
  if (typeof value === 'number') return Array(horizon).fill(Math.max(0, value));
  if (value && typeof value === 'object') {
    const inner = value.series ?? value.forecast ?? value.forecast14 ?? value.expected ?? value.dailyDemand;
    if (inner !== undefined) return demandSeries(inner, horizon);
  }
  return [];
}

function normalizeForecasts(forecasts) {
  const entries = [];
  const push = (branch, product, value) => {
    if (!branch || !product) return;
    const series = demandSeries(value);
    if (series.length === 0) return;
    const meta = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    entries.push({
      branch,
      product,
      series,
      dailyDemand: series.reduce((sum, item) => sum + item, 0) / series.length,
      leadTimeDays: Math.max(1, Number(meta.leadTimeDays) || 3),
      unitCost: Number.isFinite(Number(meta.unitCost)) ? Number(meta.unitCost) : undefined,
      price: Number.isFinite(Number(meta.price)) ? Number(meta.price) : undefined,
    });
  };

  if (Array.isArray(forecasts)) {
    forecasts.forEach((entry) => push(entry.branch ?? entry.branch_id, entry.product ?? entry.product_id, entry));
  } else if (forecasts && typeof forecasts === 'object') {
    Object.entries(forecasts).forEach(([branch, products]) => {
      if (Array.isArray(products)) {
        products.forEach((entry) => push(branch, entry.product ?? entry.product_id, entry));
      } else if (products && typeof products === 'object') {
        Object.entries(products).forEach(([product, value]) => push(branch, product, value));
      }
    });
  }
  return entries;
}

function normalizeStock(stock) {
  const map = new Map();
  if (Array.isArray(stock)) {
    stock.forEach((row) => {
      map.set(
        keyOf(row.branch ?? row.branch_id, row.product ?? row.product_id),
        Math.max(0, Number(row.onHand ?? row.stock ?? row.stock_on_hand ?? 0) || 0)
      );
    });
  } else if (stock && typeof stock === 'object') {
    Object.entries(stock).forEach(([branch, products]) => {
      if (products && typeof products === 'object' && !Array.isArray(products)) {
        Object.entries(products).forEach(([product, value]) => {
          map.set(keyOf(branch, product), Math.max(0, Number(value) || 0));
        });
      } else {
        map.set(branch, Math.max(0, Number(products) || 0));
      }
    });
  }
  return map;
}

function normalizeRisks(risks) {
  const result = { stockouts: new Map(), expiry: new Map(), supplierScores: new Map() };
  if (!risks || typeof risks !== 'object') return result;

  const addList = (items, target) => {
    if (Array.isArray(items)) {
      items.forEach((item) => {
        if (!item) return;
        const key = item.branch || item.branch_id
          ? keyOf(item.branch ?? item.branch_id, item.product ?? item.product_id)
          : keyOf(item.branchCode, item.skuCode);
        target.set(key, item);
      });
    } else if (items && typeof items === 'object') {
      Object.entries(items).forEach(([branch, products]) => {
        if (products && typeof products === 'object' && !Array.isArray(products)) {
          Object.entries(products).forEach(([product, value]) => target.set(keyOf(branch, product), value));
        }
      });
    }
  };

  addList(risks.stockouts, result.stockouts);
  addList(risks.expiry, result.expiry);
  if (Array.isArray(risks.suppliers)) {
    risks.suppliers.forEach((entry) => {
      if (entry?.supplier) result.supplierScores.set(entry.supplier, entry);
    });
  } else if (risks.suppliers && typeof risks.suppliers === 'object') {
    Object.entries(risks.suppliers).forEach(([supplier, value]) => result.supplierScores.set(supplier, value));
  }
  return result;
}

function normalizeSuppliers(suppliers) {
  if (!Array.isArray(suppliers)) return [];
  return suppliers.map((entry) => ({
    supplier: entry.supplier ?? entry.supplierName ?? entry.name ?? '',
    product: entry.product ?? entry.product_id ?? null,
    branch: entry.branch ?? entry.branch_id ?? null,
    reliabilityScore: Number(entry.reliabilityScore ?? entry.reliability ?? 0) || 0,
    leadTimeDays: Math.max(1, Number(entry.leadTimeDays ?? entry.lead_time ?? 3) || 3),
    delayProbability: Number.isFinite(Number(entry.delayProbability))
      ? Number(entry.delayProbability)
      : null,
  }));
}

function makeAction(type, branch, product, quantity, reason, impactValue, priority) {
  return {
    type,
    branch,
    product,
    quantity: Math.max(0, round1(quantity)),
    reason,
    impactValue: round1(impactValue),
    priority,
    status: 'pending',
  };
}

function discountForDays(daysToExpiry) {
  if (daysToExpiry <= 2) return 25;
  if (daysToExpiry <= 4) return 15;
  return 10;
}

function supplierDelayProbability(supplier, scoreMap) {
  if (supplier.delayProbability !== null) return supplier.delayProbability;
  const score = scoreMap.get(supplier.supplier);
  if (!score) return predictDelayProbability({ reliabilityScore: supplier.reliabilityScore, onTimeRate: supplier.reliabilityScore / 100 });
  return predictDelayProbability(score);
}

export function generateActions({ forecasts = [], risks = {}, stock = {}, suppliers = [], costs = {} } = {}) {
  const cfg = { ...DEFAULT_COSTS, ...costs };
  const entries = normalizeForecasts(forecasts);
  const stockMap = normalizeStock(stock);
  const riskMap = normalizeRisks(risks);
  const supplierList = normalizeSuppliers(suppliers);
  const actions = [];
  const coveredShortages = new Map();
  const reorderRecords = [];
  const entryByKey = new Map(entries.map((entry) => [keyOf(entry.branch, entry.product), entry]));
  const productCost = (entry) => ({
    unitCost: entry.unitCost ?? cfg.unitCost,
    price: entry.price ?? cfg.price,
  });

  const suppliersFor = (product) =>
    supplierList.filter((item) => !item.product || item.product === product);

  // 1. Transfer surplus to shortage branches, limited to 70% of each surplus.
  const products = [...new Set(entries.map((entry) => entry.product))];
  products.forEach((product) => {
    const productEntries = entries.filter((entry) => entry.product === product);
    const branchStock = {};
    productEntries.forEach((entry) => {
      branchStock[entry.branch] = stockMap.get(keyOf(entry.branch, product)) ?? 0;
    });
    const series = productEntries[0]?.series.slice(0, 14) ?? [];
    const imbalance = detectImbalance(branchStock, { forecast14: series });
    const caps = imbalance.surplusBranches.map((item) => ({
      branch: item.branch,
      remaining: Math.floor(item.unitsToMove * 0.7),
    }));
    const needs = imbalance.shortageBranches.map((item) => ({
      branch: item.branch,
      remaining: item.unitsToMove,
    }));
    const { unitCost, price } = productCost(productEntries[0]);
    const margin = Math.max(0, price - unitCost);

    let i = 0;
    let j = 0;
    while (i < caps.length && j < needs.length) {
      const quantity = Math.min(caps[i].remaining, needs[j].remaining);
      if (quantity > 0) {
        const impact = quantity * (margin - cfg.transferCostPerUnit);
        actions.push(
          makeAction(
            'Transfer',
            caps[i].branch,
            product,
            quantity,
            `Move ${round1(quantity)} surplus units to ${needs[j].branch}; transfer cost ${cfg.transferCostPerUnit}/unit`,
            impact,
            'warning'
          )
        );
        const targetKey = keyOf(needs[j].branch, product);
        coveredShortages.set(targetKey, (coveredShortages.get(targetKey) ?? 0) + quantity);
        caps[i].remaining -= quantity;
        needs[j].remaining -= quantity;
      }
      if (caps[i].remaining <= 0) i += 1;
      if (needs[j].remaining <= 0) j += 1;
    }
  });

  // 2. Reorder uncovered stockout risks, preferring reliable suppliers (>75).
  entries.forEach((entry) => {
    const key = keyOf(entry.branch, entry.product);
    let risk = riskMap.stockouts.get(key);
    if (!risk) {
      const onHand = stockMap.get(key) ?? 0;
      risk = detectStockoutRisk(entry.series.slice(0, 14), onHand, null, 0);
    }
    if (risk.severity !== 'critical' && risk.severity !== 'warning') return;

    const covered = coveredShortages.get(key) ?? 0;
    const uncovered = Math.max(0, (Number(risk.shortfallUnits) || 0) - covered);
    if (uncovered <= 0) return;

    const quantity = Math.ceil(uncovered * 1.15);
    const candidates = suppliersFor(entry.product);
    const preferred = candidates.filter((item) => item.reliabilityScore > 75);
    const pool = preferred.length > 0 ? preferred : candidates;
    const chosen = pool.slice().sort((a, b) => b.reliabilityScore - a.reliabilityScore)[0];
    const { unitCost, price } = productCost(entry);
    const impact = quantity * (price - unitCost) - cfg.orderCostPerOrder;
    const priority = risk.severity === 'critical' ? 'critical' : 'warning';

    const record = makeAction(
      'Reorder',
      entry.branch,
      entry.product,
      quantity,
      `Reorder ${quantity} units for ${risk.severity} stockout in ${risk.daysToStockout ?? '?'} days${chosen ? ` via ${chosen.supplier}` : ''}`,
      impact,
      priority
    );
    actions.push(record);
    reorderRecords.push({ action: record, entry, chosen, delayProbability: chosen ? supplierDelayProbability(chosen, riskMap.supplierScores) : 0 });
  });

  // 3. Split reorders when the chosen supplier's delay probability exceeds 0.4.
  reorderRecords.forEach(({ action, entry, chosen, delayProbability }) => {
    if (delayProbability <= 0.4) return;
    const reliable = suppliersFor(entry.product)
      .slice()
      .sort((a, b) => b.reliabilityScore - a.reliabilityScore);
    if (reliable.length < 2) return;
    const primary = chosen && chosen.reliabilityScore > 75 ? chosen : reliable[0];
    const secondary = reliable.find((item) => item.supplier !== primary.supplier);
    if (!secondary) return;
    const { unitCost, price } = productCost(entry);
    const impact = action.quantity * (price - unitCost) * delayProbability * 0.35 - cfg.orderCostPerOrder;
    actions.push(
      makeAction(
        'Split',
        entry.branch,
        entry.product,
        action.quantity,
        `Split order between ${primary.supplier} and ${secondary.supplier}; delay probability ${Math.round(delayProbability * 100)}%`,
        impact,
        action.priority
      )
    );
  });

  // 4. Discount and 5. Bundle for expiry risks.
  riskMap.expiry.forEach((risk, key) => {
    if (!risk.atRisk) return;
    const [branch, product] = key.split('|');
    const entry = entryByKey.get(key);
    const { unitCost, price } = productCost(entry);
    const daysToExpiry = Math.max(0, Number(risk.daysToExpiry) || 0);
    const unsoldUnits = Math.max(0, Number(risk.unsoldUnits) || 0);
    if (unsoldUnits <= 0) return;
    const discountPct = discountForDays(daysToExpiry);
    const series = entry?.series ?? [];
    const baselineDemand = series.slice(0, daysToExpiry || 1).reduce((sum, value) => sum + value, 0);
    const liftedDemand = baselineDemand * (1 + ((discountPct / 100) * (cfg.discountLiftFactor - 1)));
    const soldUnits = Math.min(unsoldUnits, liftedDemand);
    const recoveredRevenue = soldUnits * price * (1 - discountPct / 100);
    const wasteAvoided = soldUnits * unitCost;
    const priority = risk.severity === 'critical' ? 'critical' : 'warning';

    actions.push(
      makeAction(
        'Discount',
        branch,
        product,
        soldUnits,
        `Apply ${discountPct}% discount to ${round1(soldUnits)} units expiring in ${daysToExpiry} days`,
        recoveredRevenue - wasteAvoided,
        priority
      )
    );

    // Bundle with the highest-demand product in the same branch.
    const partner = entries
      .filter((item) => item.branch === branch && item.product !== product)
      .sort((a, b) => b.dailyDemand - a.dailyDemand)[0];
    if (partner) {
      const partnerCosts = productCost(partner);
      const partnerMargin = Math.max(0, partnerCosts.price - partnerCosts.unitCost);
      const bundleQty = Math.min(unsoldUnits, Math.max(1, Math.round(partner.dailyDemand * 2)));
      const impact = bundleQty * (price * 0.85 - unitCost + partnerMargin * 0.5);
      actions.push(
        makeAction(
          'Bundle',
          branch,
          product,
          bundleQty,
          `Bundle with high-demand ${partner.product} at ${branch}; ${daysToExpiry} days to expiry`,
          impact,
          priority
        )
      );
    }
  });

  // 6. Hold when stock covers forecast demand over the lead time.
  entries.forEach((entry) => {
    const key = keyOf(entry.branch, entry.product);
    if (riskMap.stockouts.has(key) || riskMap.expiry.has(key)) return;
    const onHand = stockMap.get(key) ?? 0;
    const leadDemand = entry.series.slice(0, entry.leadTimeDays).reduce((sum, value) => sum + value, 0);
    if (leadDemand <= 0 || onHand < leadDemand) return;
    const excess = onHand - leadDemand;
    const impact = cfg.orderCostPerOrder + excess * cfg.holdBenefitPerUnit - excess * cfg.holdingCostPerUnit;
    actions.push(
      makeAction(
        'Hold',
        entry.branch,
        entry.product,
        excess,
        `Hold stock; ${round1(onHand)} units cover ${entry.leadTimeDays}-day lead time demand of ${round1(leadDemand)} units`,
        impact,
        'routine'
      )
    );
  });

  return actions
    .sort((a, b) =>
      (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9) ||
      b.impactValue - a.impactValue ||
      a.type.localeCompare(b.type) ||
      a.branch.localeCompare(b.branch) ||
      a.product.localeCompare(b.product)
    )
    .map((action, index) => ({ id: `ACT-${String(index + 1).padStart(4, '0')}`, ...action }));
}

export default generateActions;
