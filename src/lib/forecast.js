// Browser-side forecasting: Holt-Winters (period 7), seasonal-naive fallback,
// learned festival uplift, and residual-based 10th/90th percentile bands.

import { mean, standardDeviation } from './forecasting.js';
import { mape } from './metrics.js';

const PERIOD = 7;
const Z_80 = 1.2816; // 10th / 90th percentile standard normal quantile
const LOW_VARIANCE_CV = 0.08;
const DAY_MS = 86400000;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round1(value) {
  return Number(value.toFixed(1));
}

function addDays(iso, days) {
  const date = new Date(`${String(iso).trim()}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function normalizeSeries(history) {
  return (Array.isArray(history) ? history : []).filter(Number.isFinite).map((value) => Math.max(0, value));
}

function festivalDatesFromOptions(options) {
  const dates = new Set();
  if (Array.isArray(options.festivalDates)) {
    options.festivalDates.forEach((date) => dates.add(date));
  }
  if (Array.isArray(options.calendar)) {
    options.calendar.forEach((row) => {
      if (row.is_festival || row.isFestival) dates.add(row.date);
    });
  }
  return dates;
}

function historicalFestivalFlags(series, options) {
  if (Array.isArray(options.festivalFlags)) {
    return Array.from({ length: series.length }, (_, index) => Boolean(options.festivalFlags[index]));
  }
  const festivalDates = festivalDatesFromOptions(options);
  if (options.startDate && festivalDates.size > 0) {
    return series.map((_, index) => festivalDates.has(addDays(options.startDate, index)));
  }
  return Array(series.length).fill(false);
}

function futureFestivalFlags(series, horizon, historyFlags, options) {
  if (Array.isArray(options.futureFestivalFlags)) {
    return Array.from({ length: horizon }, (_, index) => Boolean(options.futureFestivalFlags[index]));
  }
  const festivalDates = festivalDatesFromOptions(options);
  if (options.startDate && festivalDates.size > 0) {
    const futureStart = options.futureStartDate ?? addDays(options.startDate, series.length);
    return Array.from({ length: horizon }, (_, index) =>
      futureStart ? festivalDates.has(addDays(futureStart, index)) : false
    );
  }
  // Infer recurring weekday festivals when no explicit future calendar is given.
  const n = series.length;
  return Array.from({ length: horizon }, (_, index) => {
    const position = n + index;
    return historyFlags.some((flag, day) => flag && (position - day) % PERIOD === 0);
  });
}

function weekdayAt(index, startDate) {
  if (!startDate) return index % PERIOD;
  const date = new Date(`${addDays(startDate, index)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? index % PERIOD : date.getUTCDay();
}

function computeFestivalUplift(series, flags) {
  const festival = [];
  const normal = [];
  series.forEach((value, index) => {
    if (flags[index]) festival.push(value);
    else normal.push(value);
  });
  if (festival.length === 0 || normal.length === 0 || mean(normal) <= 0) {
    return { multiplier: 1, upliftPct: 0 };
  }
  const multiplier = clamp(mean(festival) / mean(normal), 0.5, 2.5);
  return { multiplier, upliftPct: (multiplier - 1) * 100 };
}

function computeWeekendEffect(series, startDate) {
  const weekend = [];
  const weekday = [];
  series.forEach((value, index) => {
    const day = weekdayAt(index, startDate);
    if (day === 0 || day === 6) weekend.push(value);
    else weekday.push(value);
  });
  if (weekend.length === 0 || weekday.length === 0 || mean(weekday) <= 0) return 0;
  return clamp((mean(weekend) / mean(weekday) - 1) * 100, -50, 100);
}

export function fitHoltWinters(series, { alpha = 0.35, beta = 0.08, gamma = 0.25 } = {}) {
  const n = series.length;
  if (n === 0) return { level: 0, trend: 0, seasonal: Array(PERIOD).fill(0) };

  const firstSeason = series.slice(0, Math.min(PERIOD, n));
  let level = mean(firstSeason);
  let trend = 0;
  if (n >= PERIOD * 2) {
    trend = (mean(series.slice(PERIOD, PERIOD * 2)) - level) / PERIOD;
  } else if (n > 1) {
    trend = ((series[n - 1] - series[0]) / (n - 1)) * 0.25;
  }

  const seasonal = Array(PERIOD).fill(0);
  for (let index = 0; index < Math.min(PERIOD, n); index += 1) {
    seasonal[index] = series[index] - level;
  }

  for (let t = 0; t < n; t += 1) {
    const index = t % PERIOD;
    const previousLevel = level;
    level = alpha * (series[t] - seasonal[index]) + (1 - alpha) * (level + trend);
    trend = beta * (level - previousLevel) + (1 - beta) * trend;
    seasonal[index] = gamma * (series[t] - level) + (1 - gamma) * seasonal[index];
  }
  return { level, trend, seasonal };
}

function predictOneStep(model, train, targetIndex, multiplier) {
  if (train.length === 0) return 0;
  let base;
  if (model === 'seasonal-naive') {
    base = train.length >= PERIOD
      ? train[train.length - PERIOD + ((targetIndex - train.length) % PERIOD)]
      : train[train.length - 1];
  } else {
    const state = fitHoltWinters(train);
    base = state.level + state.trend + state.seasonal[targetIndex % PERIOD];
  }
  return Math.max(0, base * multiplier);
}

function backtestMape(series, flags, multiplier, model) {
  const n = series.length;
  const window = Math.min(14, Math.max(0, n - 3));
  if (window === 0) return 0;
  const actual = [];
  const predicted = [];
  for (let k = window; k >= 1; k -= 1) {
    const cut = n - k;
    const train = series.slice(0, cut);
    actual.push(series[cut]);
    predicted.push(predictOneStep(model, train, cut, flags[cut] ? multiplier : 1));
  }
  return mape(actual, predicted);
}

export function forecastSeries(history, horizonDays, options = {}) {
  const series = normalizeSeries(history);
  const horizon = Math.max(0, Math.floor(horizonDays));
  if (horizon === 0 || series.length === 0) return [];

  const settings = options && typeof options === 'object' ? options : {};
  const historyFlags = historicalFestivalFlags(series, settings);
  const futureFlags = futureFestivalFlags(series, horizon, historyFlags, settings);
  const { multiplier, upliftPct } = computeFestivalUplift(series, historyFlags);
  const weekendEffect = computeWeekendEffect(series, settings.startDate);

  const avg = mean(series);
  const cv = avg > 0 ? standardDeviation(series) / avg : 0;
  let model = 'holt-winters';
  if (cv < LOW_VARIANCE_CV && series.length >= PERIOD * 2) {
    model = 'seasonal-naive';
  } else {
    const hwMape = backtestMape(series, historyFlags, multiplier, 'holt-winters');
    const naiveMape = backtestMape(series, historyFlags, multiplier, 'seasonal-naive');
    model = naiveMape < hwMape ? 'seasonal-naive' : 'holt-winters';
  }

  const state = fitHoltWinters(series);
  const trendPctPerDay = state.level > 0 ? clamp((state.trend / state.level) * 100, -20, 20) : 0;
  const drivers = {
    festivalUplift: round1(upliftPct),
    weekendEffect: round1(weekendEffect),
    trend: round1(trendPctPerDay),
  };

  // Residual standard deviation from one-step backtests over the last 28 days.
  const residualWindow = Math.min(28, Math.max(0, series.length - 3));
  const residuals = [];
  for (let k = residualWindow; k >= 1; k -= 1) {
    const cut = series.length - k;
    residuals.push(
      series[cut] - predictOneStep(model, series.slice(0, cut), cut, historyFlags[cut] ? multiplier : 1)
    );
  }
  const residualStdDev = residuals.length > 1
    ? standardDeviation(residuals)
    : standardDeviation(series);

  const n = series.length;
  return Array.from({ length: horizon }, (_, index) => {
    const step = index + 1;
    let base;
    if (model === 'seasonal-naive') {
      base = n >= PERIOD ? series[n - PERIOD + (index % PERIOD)] : series[n - 1];
    } else {
      base = state.level + state.trend * step + state.seasonal[(n + index) % PERIOD];
    }
    const expected = Math.max(0, base * (futureFlags[index] ? multiplier : 1));
    const band = Z_80 * residualStdDev * Math.sqrt(1 + step / PERIOD);
    const expectedRounded = round1(expected);
    const lower = Math.min(expectedRounded, round1(Math.max(0, expected - band)));
    const upper = Math.max(expectedRounded, round1(expected + band));

    return { expected: expectedRounded, lower, upper, drivers: { ...drivers } };
  });
}

export function explainForecast({ expected = 0, lower = 0, upper = 0, drivers = {}, unit = 'units' } = {}) {
  const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const reasons = [];
  const festival = Number(drivers.festivalUplift) || 0;
  const weekend = Number(drivers.weekendEffect) || 0;
  const trend = Number(drivers.trend) || 0;

  if (Math.abs(festival) >= 1) {
    reasons.push(
      festival > 0
        ? `festival uplift of ${numberFormat.format(festival)}%`
        : `festival effect of ${numberFormat.format(festival)}%`
    );
  }
  if (Math.abs(weekend) >= 1) {
    reasons.push(`weekend effect of ${numberFormat.format(weekend)}%`);
  }
  if (Math.abs(trend) >= 1) {
    reasons.push(`trend of ${trend > 0 ? '+' : ''}${numberFormat.format(trend)}% per day`);
  }

  const reasonText = reasons.length > 0
    ? ` Main reason: ${reasons.join(' and ')}.`
    : ' Main reason: stable baseline demand.';

  return `Expected demand ${numberFormat.format(expected)} ${unit}. ` +
    `Likely range ${numberFormat.format(lower)} to ${numberFormat.format(upper)} ${unit}.` +
    reasonText;
}

export default forecastSeries;
