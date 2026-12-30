// Pure risk and supplier scoring functions for SupplyChain IQ. No React imports.

import { mean, standardDeviation } from './forecasting.js';

const DAY_MS = 86400000;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round1(value) {
  return Number(Number(value).toFixed(1));
}

function demandPerDay(forecast = []) {
  if (!Array.isArray(forecast)) return [];
  return forecast.map((point) => {
    if (typeof point === 'number') return Math.max(0, point);
    const value = Number(point?.expected ?? point?.predicted ?? point?.demand ?? 0);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  });
}

function parseDate(value) {
  const date = new Date(`${String(value ?? '').trim()}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function detectStockoutRisk(forecast, currentStock = 0, nextDeliveryDay = null, deliveryQty = 0) {
  const daily = demandPerDay(forecast);
  const stock = Math.max(0, Number(currentStock) || 0);
  const delivery = Math.max(0, Number(deliveryQty) || 0);
  const deliveryDay = Number.isFinite(Number(nextDeliveryDay)) && Number(nextDeliveryDay) > 0
    ? Math.floor(Number(nextDeliveryDay))
    : null;

  let cumulativeDemand = 0;
  for (let index = 0; index < daily.length; index += 1) {
    const day = index + 1;
    const available = stock + (deliveryDay !== null && day >= deliveryDay ? delivery : 0);
    cumulativeDemand += daily[index];
    if (cumulativeDemand > available) {
      const daysToStockout = day;
      return {
        atRisk: true,
        daysToStockout,
        shortfallUnits: round1(cumulativeDemand - available),
        severity: daysToStockout <= 2 ? 'critical' : daysToStockout <= 5 ? 'warning' : 'ok',
      };
    }
  }

  return { atRisk: false, daysToStockout: null, shortfallUnits: 0, severity: 'ok' };
}

export function detectExpiryRisk(batch = {}, forecast = [], today) {
  const quantity = Math.max(0, Number(batch.quantity) || 0);
  const unitCost = Math.max(0, Number(batch.unitCost) || 0);
  const daily = demandPerDay(forecast);
  const todayDate = parseDate(today);
  const expiryDate = parseDate(batch.expiryDate);
  const daysToExpiry = todayDate && expiryDate
    ? Math.max(0, Math.floor((expiryDate.getTime() - todayDate.getTime()) / DAY_MS))
    : 0;

  let sold = 0;
  let daysNeeded = 0;
  for (let index = 0; index < daily.length; index += 1) {
    sold += daily[index];
    if (quantity === 0) {
      daysNeeded = 0;
      break;
    }
    if (sold >= quantity) {
      daysNeeded = index + 1;
      break;
    }
  }
  if (quantity > 0 && sold < quantity) daysNeeded = null;

  const sellableWindow = Math.min(daysToExpiry, daily.length);
  const demandBeforeExpiry = daily.slice(0, sellableWindow).reduce((sum, value) => sum + value, 0);
  const unsoldUnits = round1(Math.max(0, quantity - demandBeforeExpiry));
  const wasteValue = round1(unsoldUnits * unitCost);
  const atRisk = unsoldUnits > 0;
  const unsoldRatio = quantity > 0 ? unsoldUnits / quantity : 0;
  const severity = !atRisk ? 'ok' : unsoldRatio >= 0.5 || daysToExpiry <= 2 ? 'critical' : 'warning';

  return {
    atRisk,
    unsoldUnits,
    wasteValue,
    severity,
    daysToExpiry,
    daysToSell: daysNeeded,
  };
}

export function scoreSupplier(orders = []) {
  const valid = Array.isArray(orders) ? orders : [];
  let onTime = 0;
  let dated = 0;
  let totalOrdered = 0;
  let totalReceived = 0;
  const delays = [];

  valid.forEach((order) => {
    const ordered = Number(order.qty_ordered ?? order.qtyOrdered ?? 0) || 0;
    const received = Number(order.qty_received ?? order.qtyReceived ?? 0) || 0;
    totalOrdered += Math.max(0, ordered);
    totalReceived += Math.max(0, received);

    const expected = parseDate(order.expected_date ?? order.expectedDate);
    const delivered = parseDate(order.delivered_date ?? order.deliveredDate);
    if (!expected || !delivered) return;
    dated += 1;
    const delay = Math.max(0, (delivered.getTime() - expected.getTime()) / DAY_MS);
    delays.push(delay);
    if (delay === 0) onTime += 1;
  });

  const orderCount = valid.length;
  const onTimeRate = dated > 0 ? onTime / dated : 0;
  const fillRate = totalOrdered > 0 ? clamp(totalReceived / totalOrdered, 0, 1) : 0;
  const averageDelayDays = delays.length > 0 ? round1(mean(delays)) : 0;
  const delayStdDev = delays.length > 1 ? round1(standardDeviation(delays)) : 0;
  const timeliness = clamp(1 - averageDelayDays / 7, 0, 1);
  const consistency = clamp(1 - delayStdDev / 7, 0, 1);
  const reliabilityScore = orderCount === 0
    ? 0
    : round1(clamp(100 * (0.5 * onTimeRate + 0.35 * fillRate + 0.15 * (0.6 * timeliness + 0.4 * consistency)), 0, 100));

  return {
    onTimeRate,
    fillRate,
    averageDelayDays,
    delayStdDev,
    reliabilityScore,
    orderCount,
  };
}

export function predictDelayProbability(supplierScore) {
  if (supplierScore === null || supplierScore === undefined) return 0.5;
  if (typeof supplierScore !== 'object') {
    if (!Number.isFinite(Number(supplierScore))) return 0.5;
    const score = clamp(Number(supplierScore), 0, 100) / 100;
    return round1(1 - score);
  }
  if (supplierScore.orderCount === 0) return 0.5;

  const onTimeRate = clamp(Number(supplierScore.onTimeRate) || 0, 0, 1);
  const delayStdDev = Math.max(0, Number(supplierScore.delayStdDev) || 0);
  const averageDelayDays = Math.max(0, Number(supplierScore.averageDelayDays) || 0);
  const reliability = clamp((Number(supplierScore.reliabilityScore) || 0) / 100, 0, 1);

  const probability =
    (1 - onTimeRate) * 0.55 +
    clamp(delayStdDev / 14, 0, 0.5) * 0.25 +
    clamp(averageDelayDays / 14, 0, 0.3) * 0.1 +
    (1 - reliability) * 0.1;

  return round1(clamp(probability, 0, 1));
}

export function detectImbalance(stockByBranch, product) {
  let forecast = [];
  if (typeof product === 'number') {
    forecast = Array(14).fill(Math.max(0, product));
  } else if (product && Array.isArray(product.forecast14)) {
    forecast = demandPerDay(product.forecast14).slice(0, 14);
  } else if (product && Array.isArray(product.forecast)) {
    forecast = demandPerDay(product.forecast).slice(0, 14);
  } else if (product && Number.isFinite(Number(product.dailyDemand))) {
    forecast = Array(14).fill(Math.max(0, Number(product.dailyDemand)));
  }
  if (forecast.length < 14) forecast = [...forecast, ...Array(14 - forecast.length).fill(0)];
  const need14Days = round1(forecast.reduce((sum, value) => sum + value, 0));

  const entries = Array.isArray(stockByBranch)
    ? stockByBranch.map((row) => ({
        branch: row.branch ?? row.branch_id ?? row.branchId ?? row.code,
        stock: Number(row.stock_on_hand ?? row.stock ?? row.onHand ?? 0) || 0,
      }))
    : Object.entries(stockByBranch ?? {}).map(([branch, value]) => ({
        branch,
        stock: Number(typeof value === 'object' ? (value.stock_on_hand ?? value.stock ?? value.onHand) : value) || 0,
      }));

  const surplusBranches = [];
  const shortageBranches = [];
  entries.forEach(({ branch, stock }) => {
    const delta = round1(stock - need14Days);
    if (delta > 0) surplusBranches.push({ branch, unitsToMove: delta });
    else if (delta < 0) shortageBranches.push({ branch, unitsToMove: round1(-delta) });
  });

  surplusBranches.sort((a, b) => b.unitsToMove - a.unitsToMove);
  shortageBranches.sort((a, b) => b.unitsToMove - a.unitsToMove);

  // Greedy transfer plan from largest surplus to largest shortage.
  const available = surplusBranches.map((item) => ({ ...item }));
  const needed = shortageBranches.map((item) => ({ ...item }));
  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < available.length && j < needed.length) {
    const units = round1(Math.min(available[i].unitsToMove, needed[j].unitsToMove));
    if (units > 0) transfers.push({ from: available[i].branch, to: needed[j].branch, units });
    available[i].unitsToMove = round1(available[i].unitsToMove - units);
    needed[j].unitsToMove = round1(needed[j].unitsToMove - units);
    if (available[i].unitsToMove <= 0) i += 1;
    if (needed[j].unitsToMove <= 0) j += 1;
  }

  return { surplusBranches, shortageBranches, transfers, need14Days };
}

export default {
  detectStockoutRisk,
  detectExpiryRisk,
  scoreSupplier,
  predictDelayProbability,
  detectImbalance,
};
