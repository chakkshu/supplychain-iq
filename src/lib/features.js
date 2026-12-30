// Pure feature-table builder: one row per branch, product, and day.

const DAY_MS = 86400000;

function parseDate(iso) {
  const date = new Date(`${String(iso ?? '').trim()}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addDays(iso, days) {
  const date = parseDate(iso);
  if (!date) return null;
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function linearSlope(values) {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((sum, value) => sum + value, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (let index = 0; index < n; index += 1) {
    numerator += (index - xMean) * (values[index] - yMean);
    denominator += (index - xMean) ** 2;
  }
  return denominator === 0 ? 0 : Number((numerator / denominator).toFixed(3));
}

function buildSupplierLeadTimes(suppliers = []) {
  const totals = new Map();
  suppliers.forEach((row) => {
    const ordered = parseDate(row.ordered_date);
    const promised = parseDate(row.expected_date) ?? parseDate(row.delivered_date);
    if (!ordered || !promised) return;
    const days = (promised.getTime() - ordered.getTime()) / DAY_MS;
    if (days < 0 || days > 60) return;
    const keys = [`${row.branch_id}|${row.product_id}`, row.product_id ?? ''];
    keys.forEach((key) => {
      if (!key) return;
      const current = totals.get(key) ?? { sum: 0, count: 0 };
      totals.set(key, { sum: current.sum + days, count: current.count + 1 });
    });
  });
  const leadTimes = new Map();
  totals.forEach((value, key) => leadTimes.set(key, Number((value.sum / value.count).toFixed(1))));
  return leadTimes;
}

export function buildFeatureTable({
  sales = [],
  calendar = [],
  weather = [],
  suppliers = [],
  defaultLeadTime = 3,
} = {}) {
  const calendarByDate = new Map(calendar.map((row) => [row.date, row]));
  const weatherByDate = new Map(weather.map((row) => [row.date, row]));
  const leadTimes = buildSupplierLeadTimes(suppliers);

  const demandBySeries = new Map();
  sales.forEach((row) => {
    if (!parseDate(row.date) || !row.branch_id || !row.product_id) return;
    const key = `${row.branch_id}|${row.product_id}`;
    if (!demandBySeries.has(key)) {
      demandBySeries.set(key, { branchId: row.branch_id, productId: row.product_id, byDate: new Map() });
    }
    const series = demandBySeries.get(key);
    const value = asNumber(row.units_sold);
    series.byDate.set(row.date, (series.byDate.get(row.date) ?? 0) + value);
  });

  const features = [];
  demandBySeries.forEach(({ branchId, productId, byDate }) => {
    const dates = [...byDate.keys()].sort();
    if (dates.length === 0) return;
    const first = parseDate(dates[0]);
    const last = parseDate(dates[dates.length - 1]);
    const leadTime =
      leadTimes.get(`${branchId}|${productId}`) ??
      leadTimes.get(productId) ??
      defaultLeadTime;

    for (let cursor = first.getTime(); cursor <= last.getTime(); cursor += DAY_MS) {
      const date = new Date(cursor).toISOString().slice(0, 10);
      const dayOfWeek = new Date(cursor).getUTCDay();
      const month = new Date(cursor).getUTCMonth() + 1;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;
      const calendarRow = calendarByDate.get(date) ?? {};
      const weatherRow = weatherByDate.get(date) ?? {};
      const isFestival = asNumber(calendarRow.is_festival) ? 1 : 0;
      const isHoliday = asNumber(calendarRow.is_holiday) ? 1 : 0;
      const promoFlag =
        calendarRow.is_promo !== undefined
          ? asNumber(calendarRow.is_promo) ? 1 : 0
          : isFestival || isHoliday ? 1 : 0;

      const demandAt = (offset) => {
        const pastDate = addDays(date, -offset);
        return pastDate ? (byDate.get(pastDate) ?? 0) : 0;
      };
      const meanPast = (window) => {
        let sum = 0;
        for (let offset = 1; offset <= window; offset += 1) sum += demandAt(offset);
        return Number((sum / window).toFixed(2));
      };

      const recent14 = [];
      for (let offset = 14; offset >= 1; offset -= 1) recent14.push(demandAt(offset));

      features.push({
        date,
        branch_id: branchId,
        product_id: productId,
        units_sold: byDate.get(date) ?? 0,
        day_of_week: dayOfWeek,
        month,
        is_weekend: isWeekend,
        is_festival: isFestival,
        lag_7: demandAt(7),
        lag_14: demandAt(14),
        lag_28: demandAt(28),
        rolling_mean_7: meanPast(7),
        rolling_mean_28: meanPast(28),
        trend_slope: linearSlope(recent14),
        promo_flag: promoFlag,
        temperature: asNumber(weatherRow.temperature_c ?? weatherRow.temperature),
        rainfall: asNumber(weatherRow.rainfall_mm ?? weatherRow.rainfall),
        supplier_lead_time: leadTime,
      });
    }
  });

  return features;
}

export default buildFeatureTable;
