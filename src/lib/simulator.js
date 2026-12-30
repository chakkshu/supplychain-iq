// Pure scenario simulation: recalculates forecasts, risks, and actions.

import { generateActions } from './optimizer.js';
import { detectExpiryRisk, detectStockoutRisk, scoreSupplier } from './risk.js';

const DAY_MS = 86400000;

function round2(value) {
  return Number(Number(value || 0).toFixed(2));
}

function addDays(iso, days) {
  const date = new Date(`${String(iso).trim()}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function getSeries(value) {
  if (Array.isArray(value)) {
    return value.map((point) =>
      Math.max(0, Number(typeof point === 'number' ? point : (point?.expected ?? point?.predicted ?? 0)) || 0)
    );
  }
  if (typeof value === 'number') return Array(14).fill(Math.max(0, value));
  if (value && typeof value === 'object') {
    const inner = value.series ?? value.forecast ?? value.forecast14 ?? value.expected ?? value.dailyDemand;
    if (inner !== undefined) return getSeries(inner);
  }
  return [];
}

function collectForecasts(forecasts = {}) {
  const entries = [];
  const push = (branch, product, value) => {
    if (!branch || !product) return;
    const series = getSeries(value);
    if (series.length === 0) return;
    const meta = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    entries.push({
      branch,
      product,
      series,
      unitCost: meta.unitCost,
      price: meta.price,
      leadTimeDays: meta.leadTimeDays,
      lower: meta.lower,
      upper: meta.upper,
      drivers: meta.drivers,
      history: meta.history,
      historyDates: meta.historyDates,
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

function stockLookup(stock = {}) {
  const map = new Map();
  if (Array.isArray(stock)) {
    stock.forEach((row) =>
      map.set(`${row.branch ?? row.branch_id}|${row.product ?? row.product_id}`, Math.max(0, Number(row.onHand ?? row.stock ?? 0) || 0))
    );
  } else if (stock && typeof stock === 'object') {
    Object.entries(stock).forEach(([branch, products]) => {
      if (products && typeof products === 'object' && !Array.isArray(products)) {
        Object.entries(products).forEach(([product, value]) =>
          map.set(`${branch}|${product}`, Math.max(0, Number(value) || 0))
        );
      }
    });
  }
  return map;
}

function promotionMultiplier(promoIntensity) {
  if (!promoIntensity) return 1;
  const intensity = promoIntensity <= 1 ? promoIntensity : promoIntensity / 100;
  return 1 + Math.min(1, Math.max(0, intensity)) * 0.5;
}

function evaluate(baseInputs, scenario) {
  const entries = collectForecasts(baseInputs.forecasts);
  const stock = stockLookup(baseInputs.stock);
  const costs = { ...baseInputs.costs };
  const promo = promotionMultiplier(scenario.promoIntensity);
  const festivalPct = scenario.festivalChangePct / 100;
  const rainPct = scenario.rainfallImpactPct / 100;
  const calendar = Array.isArray(baseInputs.calendar) ? baseInputs.calendar : [];
  const weather = Array.isArray(baseInputs.weather) ? baseInputs.weather : [];
  const priceFactor = 1 + scenario.priceChangePct / 100;

  const adjustedForecasts = entries.map((entry) => {
    const series = entry.series.map((value, index) => {
      const cal = calendar[index];
      const wet = weather[index];
      const festivalActive = cal ? Boolean(cal.is_festival || cal.isFestival) : true;
      const rainActive = wet ? Number(wet.rainfall_mm ?? wet.rainfall ?? 0) > 5 : true;
      const multiplier =
        (1 + (festivalActive ? festivalPct : 0)) *
        (1 + (rainActive ? rainPct : 0)) *
        promo;
      return round2(Math.max(0, value * multiplier));
    });
    return {
      ...entry,
      series,
      price: Number.isFinite(Number(entry.price)) ? Number(entry.price) * priceFactor : undefined,
      unitCost: entry.unitCost,
    };
  });

  const orders = Array.isArray(baseInputs.supplierOrders)
    ? baseInputs.supplierOrders.map((order) => {
        const expected = addDays(order.expected_date ?? order.expectedDate, scenario.supplierDelayDays);
        const delivered = addDays(order.delivered_date ?? order.deliveredDate, scenario.supplierDelayDays);
        return { ...order, expected_date: expected, delivered_date: delivered };
      })
    : [];

  const baseSupplierScores = Array.isArray(baseInputs.risks?.suppliers) ? baseInputs.risks.suppliers : [];
  const ordersBySupplier = new Map();
  orders.forEach((order) => {
    const name = order.supplier ?? order.supplierName ?? order.name;
    if (!name) return;
    if (!ordersBySupplier.has(name)) ordersBySupplier.set(name, []);
    ordersBySupplier.get(name).push(order);
  });
  const supplierScores = {};
  ordersBySupplier.forEach((list, name) => {
    supplierScores[name] = scoreSupplier(list);
  });
  const suppliers = (Array.isArray(baseInputs.suppliers) ? baseInputs.suppliers : []).map((supplier) => {
    const base = supplierScores[supplier.supplier] ?? baseSupplierScores.find((item) => item.supplier === supplier.supplier) ?? {};
    const delayPenalty = scenario.supplierDelayDays * 4;
    const adjustedScore = Math.max(0, Math.min(100, Number(supplier.reliabilityScore ?? base.reliabilityScore ?? 0) - delayPenalty));
    return {
      ...supplier,
      reliabilityScore: round2(adjustedScore),
      leadTimeDays: (Number(supplier.leadTimeDays ?? 3) || 3) + scenario.supplierDelayDays,
      delayProbability: Math.min(1, round2((Number(supplier.delayProbability) || 0) + scenario.supplierDelayDays * 0.05)),
    };
  });

  const supplierRiskList = Object.keys(supplierScores).length > 0
    ? Object.entries(supplierScores).map(([supplier, score]) => ({ supplier, ...score }))
    : supplierScoresList(baseSupplierScores, scenario.supplierDelayDays);

  const deliveries = baseInputs.deliveries ?? {};
  const stockouts = [];
  const expiry = [];
  const expiryBatches = Array.isArray(baseInputs.risks?.expiry) ? baseInputs.risks.expiry : [];
  const today = baseInputs.today ?? '2026-01-01';
  const unitCost = Number(costs.unitCost) || 20;
  const price = Number(costs.price) || 36;

  adjustedForecasts.forEach((entry) => {
    const key = `${entry.branch}|${entry.product}`;
    const delivery = deliveries[key] ?? {};
    const deliveryDay = Number.isFinite(Number(delivery.day)) && delivery.day > 0
      ? Number(delivery.day) + scenario.supplierDelayDays
      : null;
    stockouts.push({
      branch: entry.branch,
      product: entry.product,
      ...detectStockoutRisk(entry.series, stock.get(key) ?? 0, deliveryDay, delivery.qty ?? 0),
    });

    const batch = expiryBatches.find((item) => (item.branch ?? item.branch_id) === entry.branch && (item.product ?? item.product_id) === entry.product);
    if (batch) {
      expiry.push({
        branch: entry.branch,
        product: entry.product,
        ...detectExpiryRisk(
          { quantity: batch.quantity, expiryDate: batch.expiryDate, unitCost: batch.unitCost ?? unitCost },
          entry.series,
          today
        ),
      });
    }
  });

  const risks = { stockouts, expiry, suppliers: supplierRiskList };
  const adjustedCosts = {
    ...costs,
    price: price * priceFactor,
    unitCost,
  };
  const actions = generateActions({
    forecasts: adjustedForecasts,
    risks,
    stock: baseInputs.stock,
    suppliers,
    costs: adjustedCosts,
  });

  const stockoutProbability = stockouts.length > 0
    ? stockouts.filter((item) => item.atRisk).length / stockouts.length
    : 0;
  const expectedRevenue = adjustedForecasts.reduce(
    (sum, entry) => sum + entry.series.reduce((s, v) => s + v, 0) * (price * priceFactor - unitCost),
    0
  );
  const wasteValue = expiry.reduce((sum, item) => sum + item.wasteValue, 0);
  const transferCost = actions
    .filter((action) => action.type === 'Transfer')
    .reduce((sum, action) => sum + action.quantity * (Number(costs.transferCostPerUnit) || 0), 0);
  const profit = round2(expectedRevenue - wasteValue - transferCost);

  return { forecasts: adjustedForecasts, risks, actions, stockoutProbability, profit };
}

function supplierScoresList(scores, delayDays) {
  return scores.map((score) => ({
    ...score,
    averageDelayDays: round2((Number(score.averageDelayDays) || 0) + delayDays),
    reliabilityScore: Math.max(0, round2((Number(score.reliabilityScore) || 0) - delayDays * 4)),
  }));
}

export function runScenario(baseInputs = {}, scenario = {}) {
  const cleanScenario = {
    festivalChangePct: Number(scenario.festivalChangePct) || 0,
    supplierDelayDays: Number(scenario.supplierDelayDays) || 0,
    priceChangePct: Number(scenario.priceChangePct) || 0,
    rainfallImpactPct: Number(scenario.rainfallImpactPct) || 0,
    promoIntensity: Number(scenario.promoIntensity) || 0,
  };
  const zeroScenario = {
    festivalChangePct: 0,
    supplierDelayDays: 0,
    priceChangePct: 0,
    rainfallImpactPct: 0,
    promoIntensity: 0,
  };
  const baseline = evaluate(baseInputs, zeroScenario);
  const result = evaluate(baseInputs, cleanScenario);
  const stockoutProbabilityDelta = round2(result.stockoutProbability - baseline.stockoutProbability);
  const profitDelta = round2(result.profit - baseline.profit);

  return {
    ...result,
    deltas: {
      stockoutProbability: stockoutProbabilityDelta,
      profit: profitDelta,
      profitPct: baseline.profit !== 0 ? round2((profitDelta / Math.abs(baseline.profit)) * 100) : 0,
    },
    baseline,
  };
}

export default runScenario;
