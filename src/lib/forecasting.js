// Pure forecasting and inventory decision functions. No React imports.

export function mean(values) {
  if (!values || values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values) {
  if (!values || values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function movingAverage(values, window = 7) {
  if (!values || values.length === 0 || window < 1) return [];
  return values.map((_, index) => {
    const start = Math.max(0, index - window + 1);
    return mean(values.slice(start, index + 1));
  });
}

export function exponentialSmoothing(values, alpha = 0.35) {
  if (!values || values.length === 0) return [];
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  return values.reduce((smoothed, value, index) => {
    if (index === 0) return [value];
    smoothed.push(clampedAlpha * value + (1 - clampedAlpha) * smoothed[index - 1]);
    return smoothed;
  }, []);
}

export function linearTrend(values) {
  const n = values ? values.length : 0;
  if (n < 2) return { slope: 0, intercept: n === 1 ? values[0] : 0 };
  const xMean = (n - 1) / 2;
  const yMean = mean(values);
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i += 1) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += (i - xMean) ** 2;
  }
  const slope = denominator === 0 ? 0 : numerator / denominator;
  return { slope, intercept: yMean - slope * xMean };
}

export function weekdayFactors(values, period = 7) {
  const factors = Array.from({ length: period }, () => 0);
  if (!values || values.length === 0) return factors.map(() => 1);
  const buckets = Array.from({ length: period }, () => []);
  values.forEach((value, index) => buckets[index % period].push(value));
  const overall = mean(values);
  return buckets.map((bucket) => {
    if (bucket.length === 0 || overall <= 0) return 1;
    const ratio = mean(bucket) / overall;
    return Math.min(1.5, Math.max(0.6, ratio));
  });
}

export function forecastDemand(history, horizonDays = 14, options = {}) {
  const {
    alpha = 0.35,
    seasonality = true,
    z = 1.65,
    period = 7,
  } = options;

  const safeHistory = Array.isArray(history) ? history.filter(Number.isFinite) : [];
  const horizon = Math.max(0, Math.floor(horizonDays));
  if (horizon === 0 || safeHistory.length === 0) return [];

  const smoothed = exponentialSmoothing(safeHistory, alpha);
  const level = smoothed[smoothed.length - 1];
  const recent = safeHistory.slice(-Math.min(28, safeHistory.length));
  const { slope } = linearTrend(recent);
  const boundedSlope = Math.max(-level * 0.1, Math.min(level * 0.1, slope));
  const factors = seasonality ? weekdayFactors(safeHistory, period) : null;
  const residualStdDev = standardDeviation(
    safeHistory.map((value, index) => value - smoothed[index])
  );

  return Array.from({ length: horizon }, (_, index) => {
    const step = index + 1;
    const base = Math.max(0, level + boundedSlope * step);
    const factor = factors ? factors[(safeHistory.length + index) % period] : 1;
    const predicted = Math.max(0, base * factor);
    const band = z * residualStdDev * Math.sqrt(1 + step / period);
    return {
      day: step,
      predicted: Number(predicted.toFixed(2)),
      lower: Number(Math.max(0, predicted - band).toFixed(2)),
      upper: Number((predicted + band).toFixed(2)),
    };
  });
}

export function computeSafetyStock(dailyDemandStdDev, leadTimeDays, serviceZ = 1.65) {
  const deviation = Math.max(0, dailyDemandStdDev || 0);
  const leadTime = Math.max(0, leadTimeDays || 0);
  return serviceZ * deviation * Math.sqrt(leadTime);
}

export function computeReorderPoint(avgDailyDemand, leadTimeDays, safetyStock = 0) {
  return Math.max(0, avgDailyDemand || 0) * Math.max(0, leadTimeDays || 0) + Math.max(0, safetyStock);
}

export function computeEOQ(annualDemand, orderCost, holdingCostPerUnitYear) {
  if (annualDemand <= 0 || orderCost <= 0 || holdingCostPerUnitYear <= 0) return 0;
  return Math.sqrt((2 * annualDemand * orderCost) / holdingCostPerUnitYear);
}

export function classifyStock({
  onHand = 0,
  reorderPoint = 0,
  daysOfCover = 0,
  leadTimeDays = 0,
  overstockDays = 30,
}) {
  if (onHand <= reorderPoint * 0.5 || daysOfCover < leadTimeDays) return 'critical';
  if (onHand <= reorderPoint || daysOfCover < leadTimeDays + 3) return 'warning';
  if (daysOfCover > overstockDays) return 'overstock';
  return 'ok';
}

export function evaluateSku({
  sku,
  history = [],
  onHand = 0,
  horizonDays = 14,
  serviceZ = 1.65,
  reviewDays = 7,
}) {
  const safeHistory = Array.isArray(history) ? history.filter(Number.isFinite) : [];
  const avgDailyDemand = mean(safeHistory);
  const demandStdDev = standardDeviation(safeHistory);
  const leadTimeDays = sku?.leadTimeDays ?? 3;
  const packSize = Math.max(1, sku?.packSize ?? 1);
  const safetyStock = computeSafetyStock(demandStdDev, leadTimeDays, serviceZ);
  const reorderPoint = computeReorderPoint(avgDailyDemand, leadTimeDays, safetyStock);
  const daysOfCover = avgDailyDemand > 0 ? onHand / avgDailyDemand : Number.POSITIVE_INFINITY;
  const targetStock = reorderPoint + avgDailyDemand * reviewDays;
  const rawOrder = Math.max(0, targetStock - onHand);
  const recommendedOrder = Math.ceil(rawOrder / packSize) * packSize;
  const forecast = forecastDemand(safeHistory, horizonDays, { z: serviceZ });

  let projectedStockoutDay = null;
  let cumulative = onHand;
  for (const point of forecast) {
    cumulative -= point.predicted;
    if (cumulative <= 0) {
      projectedStockoutDay = point.day;
      break;
    }
  }

  return {
    skuCode: sku?.code ?? '',
    skuName: sku?.name ?? '',
    category: sku?.category ?? '',
    unit: sku?.unit ?? 'units',
    unitCostUsd: sku?.unitCostUsd ?? 0,
    onHand,
    avgDailyDemand,
    demandStdDev,
    safetyStock,
    reorderPoint,
    daysOfCover,
    leadTimeDays,
    recommendedOrder,
    orderValueUsd: recommendedOrder * (sku?.unitCostUsd ?? 0),
    projectedStockoutDay,
    forecast,
    status: classifyStock({ onHand, reorderPoint, daysOfCover, leadTimeDays }),
  };
}

export function buildForecastSeries(history = [], forecast = [], historyWindow = 14, unit = 'units') {
  const window = Math.max(0, Math.min(historyWindow, history.length));
  const past = history.slice(-window).map((value, index) => ({
    label: `T-${window - index}`,
    actual: value,
    predicted: null,
    lower: null,
    upper: null,
    unit,
  }));
  const future = forecast.map((point) => ({
    label: `T+${point.day}`,
    actual: null,
    predicted: point.predicted,
    lower: point.lower,
    upper: point.upper,
    unit,
  }));
  return [...past, ...future];
}

export function summarizeDecisions(decisions = []) {
  const counts = { critical: 0, warning: 0, ok: 0, overstock: 0 };
  let totalUnitsOnHand = 0;
  let totalRecommendedUnits = 0;
  let totalOrderValueUsd = 0;
  let coverTotal = 0;
  let coverCount = 0;

  decisions.forEach((decision) => {
    counts[decision.status] = (counts[decision.status] ?? 0) + 1;
    totalUnitsOnHand += decision.onHand;
    totalRecommendedUnits += decision.recommendedOrder;
    totalOrderValueUsd += decision.orderValueUsd;
    if (Number.isFinite(decision.daysOfCover)) {
      coverTotal += decision.daysOfCover;
      coverCount += 1;
    }
  });

  return {
    skuCount: decisions.length,
    ...counts,
    totalUnitsOnHand,
    totalRecommendedUnits,
    totalOrderValueUsd,
    avgDaysOfCover: coverCount > 0 ? coverTotal / coverCount : 0,
  };
}
