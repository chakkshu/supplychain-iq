import { describe, expect, it } from 'vitest';
import {
  detectExpiryRisk,
  detectImbalance,
  detectStockoutRisk,
  predictDelayProbability,
  scoreSupplier,
} from '../risk.js';

describe('detectStockoutRisk', () => {
  it('compares cumulative demand against stock plus expected delivery', () => {
    const forecast = [10, 10, 10, 10, 10, 10];
    const noDelivery = detectStockoutRisk(forecast, 25, null, 0);
    expect(noDelivery).toEqual({ atRisk: true, daysToStockout: 3, shortfallUnits: 5, severity: 'warning' });

    const withDelivery = detectStockoutRisk(forecast.slice(0, 4), 25, 3, 20);
    expect(withDelivery.atRisk).toBe(false);
    expect(withDelivery.daysToStockout).toBeNull();

    const critical = detectStockoutRisk(forecast, 15, null, 0);
    expect(critical.severity).toBe('critical');
    expect(critical.daysToStockout).toBe(2);
  });

  it('handles zero demand and zero stock', () => {
    expect(detectStockoutRisk([0, 0, 0], 0, null, 0)).toEqual({
      atRisk: false,
      daysToStockout: null,
      shortfallUnits: 0,
      severity: 'ok',
    });
    expect(detectStockoutRisk([5, 5], 0, null, 0)).toEqual({
      atRisk: true,
      daysToStockout: 1,
      shortfallUnits: 5,
      severity: 'critical',
    });
  });
});

describe('detectExpiryRisk', () => {
  it('estimates unsold units and waste value from forecast demand before expiry', () => {
    const batch = { quantity: 100, expiryDate: '2026-01-10', unitCost: 5 };
    const healthy = detectExpiryRisk(batch, Array(9).fill(15), '2026-01-01');
    expect(healthy.daysToExpiry).toBe(9);
    expect(healthy.daysToSell).toBe(7);
    expect(healthy.atRisk).toBe(false);
    expect(healthy.unsoldUnits).toBe(0);
    expect(healthy.wasteValue).toBe(0);
    expect(healthy.severity).toBe('ok');

    const risky = detectExpiryRisk(batch, Array(9).fill(8), '2026-01-01');
    expect(risky.atRisk).toBe(true);
    expect(risky.unsoldUnits).toBe(28);
    expect(risky.wasteValue).toBe(140);
    expect(risky.severity).toBe('warning');
  });

  it('handles zero demand and zero batch quantity', () => {
    const zeroDemand = detectExpiryRisk(
      { quantity: 50, expiryDate: '2026-01-05', unitCost: 4 },
      Array(5).fill(0),
      '2026-01-01'
    );
    expect(zeroDemand.atRisk).toBe(true);
    expect(zeroDemand.unsoldUnits).toBe(50);
    expect(zeroDemand.wasteValue).toBe(200);
    expect(zeroDemand.daysToSell).toBeNull();
    expect(zeroDemand.severity).toBe('critical');

    const emptyBatch = detectExpiryRisk({ quantity: 0, expiryDate: '2026-01-05', unitCost: 4 }, [10], '2026-01-01');
    expect(emptyBatch.atRisk).toBe(false);
    expect(emptyBatch.unsoldUnits).toBe(0);
  });
});

describe('scoreSupplier', () => {
  const orders = [
    { qty_ordered: 100, qty_received: 100, expected_date: '2026-01-05', delivered_date: '2026-01-05' },
    { qty_ordered: 100, qty_received: 90, expected_date: '2026-01-10', delivered_date: '2026-01-12' },
    { qty_ordered: 100, qty_received: 100, expected_date: '2026-01-15', delivered_date: '2026-01-15' },
    { qty_ordered: 100, qty_received: 80, expected_date: '2026-01-20', delivered_date: '2026-01-24' },
  ];

  it('computes on-time rate, fill rate, delay statistics, and reliability score', () => {
    const score = scoreSupplier(orders);
    expect(score.orderCount).toBe(4);
    expect(score.onTimeRate).toBe(0.5);
    expect(score.fillRate).toBe(0.925);
    expect(score.averageDelayDays).toBe(1.5);
    expect(score.delayStdDev).toBeGreaterThan(0);
    expect(score.reliabilityScore).toBeGreaterThan(0);
    expect(score.reliabilityScore).toBeLessThanOrEqual(100);
  });

  it('handles no orders and zero ordered quantities without dividing by zero', () => {
    const empty = scoreSupplier([]);
    expect(empty.orderCount).toBe(0);
    expect(empty.onTimeRate).toBe(0);
    expect(empty.fillRate).toBe(0);
    expect(empty.averageDelayDays).toBe(0);
    expect(empty.delayStdDev).toBe(0);
    expect(empty.reliabilityScore).toBe(0);

    const zeroOrdered = scoreSupplier([{ qty_ordered: 0, qty_received: 0 }]);
    expect(zeroOrdered.fillRate).toBe(0);
    expect(Number.isFinite(zeroOrdered.reliabilityScore)).toBe(true);
  });
});

describe('predictDelayProbability', () => {
  it('returns a bounded probability from on-time rate and delay variation', () => {
    const good = predictDelayProbability(scoreSupplier([
      { qty_ordered: 100, qty_received: 100, expected_date: '2026-01-05', delivered_date: '2026-01-05' },
      { qty_ordered: 100, qty_received: 100, expected_date: '2026-01-10', delivered_date: '2026-01-10' },
    ]));
    const poor = predictDelayProbability(scoreSupplier([
      { qty_ordered: 100, qty_received: 60, expected_date: '2026-01-05', delivered_date: '2026-01-15' },
      { qty_ordered: 100, qty_received: 50, expected_date: '2026-01-10', delivered_date: '2026-01-20' },
    ]));
    expect(good).toBe(0);
    expect(poor).toBeGreaterThanOrEqual(0.7);
    expect(poor).toBeLessThanOrEqual(1);
    expect(predictDelayProbability(75)).toBe(0.3);
  });

  it('returns a neutral probability with no order history', () => {
    expect(predictDelayProbability(scoreSupplier([]))).toBe(0.5);
    expect(predictDelayProbability(null)).toBe(0.5);
  });
});

describe('detectImbalance', () => {
  it('finds surplus and shortage branches plus transfer quantities', () => {
    const stock = { 'Branch 01': 400, 'Branch 02': 100, 'Branch 03': 280 };
    const result = detectImbalance(stock, { dailyDemand: 20 });
    expect(result.need14Days).toBe(280);
    expect(result.surplusBranches).toEqual([{ branch: 'Branch 01', unitsToMove: 120 }]);
    expect(result.shortageBranches).toEqual([{ branch: 'Branch 02', unitsToMove: 180 }]);
    expect(result.transfers).toEqual([{ from: 'Branch 01', to: 'Branch 02', units: 120 }]);
  });

  it('handles zero demand and zero stock', () => {
    const zeroDemand = detectImbalance({ B1: 50, B2: 0 }, { dailyDemand: 0 });
    expect(zeroDemand.need14Days).toBe(0);
    expect(zeroDemand.shortageBranches).toEqual([]);
    expect(zeroDemand.surplusBranches).toEqual([{ branch: 'B1', unitsToMove: 50 }]);

    const zeroStock = detectImbalance({ B1: 0, B2: 0 }, { forecast14: Array(14).fill(10) });
    expect(zeroStock.surplusBranches).toEqual([]);
    expect(zeroStock.shortageBranches).toEqual([
      { branch: 'B1', unitsToMove: 140 },
      { branch: 'B2', unitsToMove: 140 },
    ]);
  });
});
