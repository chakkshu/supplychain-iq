import { describe, expect, it } from 'vitest';
import {
  buildForecastSeries,
  classifyStock,
  computeEOQ,
  computeReorderPoint,
  computeSafetyStock,
  evaluateSku,
  exponentialSmoothing,
  forecastDemand,
  linearTrend,
  mean,
  movingAverage,
  standardDeviation,
  summarizeDecisions,
  weekdayFactors,
} from './forecasting.js';

describe('statistical primitives', () => {
  it('computes mean and sample standard deviation', () => {
    expect(mean([10, 20, 30])).toBe(20);
    expect(mean([])).toBe(0);
    expect(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(standardDeviation([5])).toBe(0);
  });

  it('computes trailing moving average and exponential smoothing', () => {
    expect(movingAverage([10, 20, 30], 2)).toEqual([10, 15, 25]);
    expect(exponentialSmoothing([10, 20], 0.5)).toEqual([10, 15]);
    expect(exponentialSmoothing([], 0.5)).toEqual([]);
  });

  it('detects a linear trend and weekly seasonality', () => {
    const trend = linearTrend([2, 4, 6, 8]);
    expect(trend.slope).toBeCloseTo(2);
    expect(trend.intercept).toBeCloseTo(2);
    const factors = weekdayFactors([10, 10, 10, 10, 10, 10, 30, 10, 10, 10, 10, 10, 10, 30]);
    expect(factors[6]).toBeGreaterThan(factors[0]);
  });
});

describe('forecastDemand', () => {
  it('returns an empty list for empty history or zero horizon', () => {
    expect(forecastDemand([], 7)).toEqual([]);
    expect(forecastDemand([10, 12], 0)).toEqual([]);
  });

  it('produces bounded intervals around a positive level', () => {
    const series = Array.from({ length: 28 }, (_, i) => 50 + (i % 7) * 2 + (i % 3));
    const result = forecastDemand(series, 7);
    expect(result).toHaveLength(7);
    result.forEach((point, index) => {
      expect(point.day).toBe(index + 1);
      expect(point.lower).toBeLessThanOrEqual(point.predicted);
      expect(point.predicted).toBeLessThanOrEqual(point.upper);
      expect(point.predicted).toBeGreaterThan(0);
    });
  });
});

describe('inventory math', () => {
  it('computes safety stock, reorder point, and EOQ', () => {
    expect(computeSafetyStock(4, 9, 1.65)).toBeCloseTo(19.8, 5);
    expect(computeReorderPoint(12, 3, 19.8)).toBeCloseTo(55.8, 5);
    expect(computeEOQ(1200, 40, 2)).toBeCloseTo(219.089, 3);
    expect(computeEOQ(0, 40, 2)).toBe(0);
  });

  it('classifies stock levels', () => {
    expect(classifyStock({ onHand: 10, reorderPoint: 40, daysOfCover: 1, leadTimeDays: 3 })).toBe('critical');
    expect(classifyStock({ onHand: 35, reorderPoint: 40, daysOfCover: 4, leadTimeDays: 3 })).toBe('warning');
    expect(classifyStock({ onHand: 100, reorderPoint: 40, daysOfCover: 10, leadTimeDays: 3 })).toBe('ok');
    expect(classifyStock({ onHand: 600, reorderPoint: 40, daysOfCover: 60, leadTimeDays: 3 })).toBe('overstock');
  });

  it('evaluates a SKU and summarizes a portfolio', () => {
    const sku = { code: 'SKU-1', name: 'Milk', category: 'Dairy', unit: 'units', unitCostUsd: 2, packSize: 6, leadTimeDays: 2 };
    const decision = evaluateSku({ sku, history: Array(14).fill(20), onHand: 30, horizonDays: 14 });
    expect(decision.status).toBe('critical');
    expect(decision.recommendedOrder % 6).toBe(0);
    expect(decision.forecast).toHaveLength(14);
    expect(decision.orderValueUsd).toBe(decision.recommendedOrder * 2);
    const summary = summarizeDecisions([decision]);
    expect(summary.critical).toBe(1);
    expect(summary.totalUnitsOnHand).toBe(30);
  });

  it('builds a combined history and forecast chart series', () => {
    const series = buildForecastSeries([10, 11, 12], [{ day: 1, predicted: 13, lower: 10, upper: 16 }], 2, 'kg');
    expect(series).toHaveLength(3);
    expect(series[0].label).toBe('T-2');
    expect(series[0].actual).toBe(11);
    expect(series[2].predicted).toBe(13);
    expect(series[2].unit).toBe('kg');
  });
});
