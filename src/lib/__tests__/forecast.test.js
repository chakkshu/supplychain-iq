import { describe, expect, it } from 'vitest';
import { explainForecast, forecastSeries } from '../forecast.js';
import { mae, mape, rmse } from '../metrics.js';

function syntheticFestivalHistory(days = 56, uplift = 1.28) {
  const history = [];
  const flags = [];
  for (let index = 0; index < days; index += 1) {
    const festival = index % 7 === 6;
    const baseline = 100 + Math.sin(index) * 3 + (index % 3) * 2;
    history.push(Math.round(baseline * (festival ? uplift : 1)));
    flags.push(festival);
  }
  return { history, flags };
}

describe('forecastSeries', () => {
  it('returns the requested horizon length', () => {
    const { history, flags } = syntheticFestivalHistory();
    expect(forecastSeries(history, 14, { festivalFlags: flags })).toHaveLength(14);
    expect(forecastSeries(history, 0, { festivalFlags: flags })).toEqual([]);
    expect(forecastSeries([], 7)).toEqual([]);
  });

  it('keeps lower <= expected <= upper for every future day', () => {
    const { history, flags } = syntheticFestivalHistory();
    const result = forecastSeries(history, 21, {
      festivalFlags: flags,
      futureFestivalFlags: Array.from({ length: 21 }, (_, i) => (history.length + i) % 7 === 6),
    });
    result.forEach((point) => {
      expect(point.lower).toBeLessThanOrEqual(point.expected);
      expect(point.expected).toBeLessThanOrEqual(point.upper);
      expect(point.drivers).toHaveProperty('festivalUplift');
      expect(point.drivers).toHaveProperty('weekendEffect');
      expect(point.drivers).toHaveProperty('trend');
    });
  });

  it('detects a known festival uplift in synthetic data', () => {
    const { history, flags } = syntheticFestivalHistory(56, 1.28);
    const horizon = 7;
    const futureFestivalFlags = Array.from(
      { length: horizon },
      (_, index) => (history.length + index) % 7 === 6
    );
    const result = forecastSeries(history, horizon, { festivalFlags: flags, futureFestivalFlags });
    expect(result[0].drivers.festivalUplift).toBeGreaterThan(24);
    expect(result[0].drivers.festivalUplift).toBeLessThan(32);
    const festivalDay = result.find((_, index) => futureFestivalFlags[index]);
    const normalDay = result.find((_, index) => !futureFestivalFlags[index]);
    expect(festivalDay.expected).toBeGreaterThan(normalDay.expected);
  });

  it('produces a finite MAPE and guards metrics against zero division', () => {
    const { history, flags } = syntheticFestivalHistory();
    const predicted = forecastSeries(history, 14, { festivalFlags: flags }).map((point) => point.expected);
    const actual = history.slice(-14);
    expect(Number.isFinite(mape(actual, predicted))).toBe(true);
    expect(mape([0, 0, 0], [0, 1, 2])).toBe(0);
    expect(rmse([], [])).toBe(0);
    expect(mae([10], [12])).toBe(2);
  });

  it('explains drivers in a readable sentence', () => {
    const text = explainForecast({
      expected: 750,
      lower: 690,
      upper: 810,
      drivers: { festivalUplift: 28, weekendEffect: 6, trend: 0 },
    });
    expect(text).toBe(
      'Expected demand 750 units. Likely range 690 to 810 units. Main reason: festival uplift of 28% and weekend effect of 6%.'
    );
  });
});
