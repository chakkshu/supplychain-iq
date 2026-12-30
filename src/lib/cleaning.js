// Pure data-cleaning functions for SupplyChain IQ. No React imports, no side effects.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const SUPPLIER_CANONICAL = {
  amul: 'Amul Dairy',
  'amul dairy': 'Amul Dairy',
  britannia: 'Britannia Industries',
  'britannia industries': 'Britannia Industries',
  parle: 'Parle Products',
  'parle products': 'Parle Products',
  itc: 'ITC Limited',
  'itc limited': 'ITC Limited',
};

function cloneWithFlag(row, flag) {
  const next = { ...row };
  next._flags = Array.isArray(row._flags) ? [...row._flags, flag] : [flag];
  return next;
}

function groupKey(row, groupKeys = ['branch_id', 'product_id']) {
  return JSON.stringify(groupKeys.map((key) => row[key] ?? ''));
}

export function removeExactDuplicateRows(rows = []) {
  const seen = new Set();
  const cleaned = [];
  let duplicatesRemoved = 0;

  rows.forEach((row) => {
    const keys = Object.keys(row).sort();
    const signature = JSON.stringify(keys.map((key) => [key, row[key]]));
    if (seen.has(signature)) {
      duplicatesRemoved += 1;
      return;
    }
    seen.add(signature);
    cleaned.push({ ...row });
  });

  return { rows: cleaned, duplicatesRemoved };
}

export function parseIsoDate(value) {
  const text = String(value ?? '').trim();
  if (!ISO_DATE.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text ? null : text;
}

export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function flagAndFillMissingDates(
  rows = [],
  { groupKeys = ['branch_id', 'product_id'], dateKey = 'date', stockKey = 'stock_on_hand', salesKey = 'units_sold' } = {}
) {
  const validByGroup = new Map();
  const unparseable = [];
  let missingDatesFlagged = 0;
  let gapDaysFilled = 0;

  rows.forEach((row) => {
    if (!parseIsoDate(row[dateKey])) {
      unparseable.push(cloneWithFlag(row, 'missing_date'));
      missingDatesFlagged += 1;
      return;
    }
    const key = groupKey(row, groupKeys);
    if (!validByGroup.has(key)) validByGroup.set(key, []);
    validByGroup.get(key).push({ ...row });
  });

  const filled = [];
  validByGroup.forEach((group) => {
    group.sort((a, b) => String(a[dateKey]).localeCompare(String(b[dateKey])));
    const firstDate = parseIsoDate(group[0][dateKey]);
    const lastDate = parseIsoDate(group[group.length - 1][dateKey]);
    const byDate = new Map(group.map((row) => [row[dateKey], row]));

    let lastKnown = group[0];
    let cursor = firstDate;
    while (cursor && cursor <= lastDate) {
      const existing = byDate.get(cursor);
      if (existing) {
        filled.push(existing);
        lastKnown = existing;
      } else {
        const lastStock = Number(lastKnown[stockKey]);
        filled.push({
          ...lastKnown,
          [dateKey]: cursor,
          [stockKey]: Number.isFinite(lastStock) ? lastStock : 0,
          [salesKey]: 0,
          _filled_gap: true,
          _flags: [...(lastKnown._flags ?? []), 'filled_gap'],
        });
        gapDaysFilled += 1;
      }
      cursor = addDays(cursor, 1);
    }
  });

  return {
    rows: [...filled, ...unparseable],
    missingDatesFlagged,
    gapDaysFilled,
  };
}

export function clampNegativeStock(rows = [], { stockKey = 'stock_on_hand' } = {}) {
  let negativeStockClamped = 0;
  const cleaned = rows.map((row) => {
    const value = Number(row[stockKey]);
    if (!Number.isFinite(value) || value >= 0) return { ...row };
    negativeStockClamped += 1;
    const next = cloneWithFlag(row, 'negative_stock_clamped');
    next[stockKey] = 0;
    next._negative_stock_clamped = true;
    return next;
  });
  return { rows: cleaned, negativeStockClamped };
}

function canonicalSupplierName(raw) {
  const compact = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ');
  const key = compact
    .split(' ')
    .filter((token) => !['ltd', 'limited', 'pvt', 'private', 'co', 'coop', 'cooperative', 'corp'].includes(token))
    .join(' ');
  return SUPPLIER_CANONICAL[compact] ?? SUPPLIER_CANONICAL[key] ?? String(raw ?? '').trim();
}

export function normalizeSupplierNames(rows = [], { supplierKey = 'supplier' } = {}) {
  let supplierNamesNormalized = 0;
  const cleaned = rows.map((row) => {
    const original = String(row[supplierKey] ?? '').trim();
    const canonical = canonicalSupplierName(original);
    if (!canonical || canonical === original) return { ...row };
    supplierNamesNormalized += 1;
    const next = cloneWithFlag(row, 'supplier_normalized');
    next[supplierKey] = canonical;
    next._supplier_raw = original;
    return next;
  });
  return { rows: cleaned, supplierNamesNormalized };
}

export function estimateCensoredDemand(
  rows = [],
  {
    stockKey = 'stock_on_hand',
    salesKey = 'units_sold',
    window = 7,
    uplift = 1.1,
    groupKeys = ['branch_id', 'product_id'],
    dateKey = 'date',
  } = {}
) {
  const groups = new Map();
  rows.forEach((row, originalIndex) => {
    const key = groupKey(row, groupKeys);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ row: { ...row }, originalIndex });
  });

  let censoredDemandEstimated = 0;
  let censoredUnitsAdded = 0;
  const result = new Array(rows.length);

  groups.forEach((group) => {
    group.sort(
      (a, b) =>
        String(a.row[dateKey]).localeCompare(String(b.row[dateKey])) || a.originalIndex - b.originalIndex
    );
    group.forEach((entry, index) => {
      const row = entry.row;
      if (Number(row[stockKey]) !== 0) return;

      const neighbors = [];
      for (let offset = 1; offset < group.length && neighbors.length < window; offset += 1) {
        const before = group[index - offset]?.row;
        if (neighbors.length < window && before && Number(before[salesKey]) > 0) {
          neighbors.push(Number(before[salesKey]));
        }
        const after = group[index + offset]?.row;
        if (neighbors.length < window && after && Number(after[salesKey]) > 0) {
          neighbors.push(Number(after[salesKey]));
        }
      }
      if (neighbors.length === 0) return;

      const baseline = neighbors.reduce((sum, value) => sum + value, 0) / neighbors.length;
      const estimate = Number((baseline * uplift).toFixed(1));
      const original = Number(row[salesKey]) || 0;
      row[salesKey] = estimate;
      row._censored_adjustment = {
        original,
        estimated: estimate,
        basisDays: neighbors.length,
        uplift,
      };
      const flagged = cloneWithFlag(row, 'censored_demand');
      result[entry.originalIndex] = flagged;
      censoredDemandEstimated += 1;
      censoredUnitsAdded += estimate - original;
    });
    group.forEach((entry) => {
      if (!result[entry.originalIndex]) result[entry.originalIndex] = entry.row;
    });
  });

  return {
    rows: result,
    censoredDemandEstimated,
    censoredUnitsAdded: Number(censoredUnitsAdded.toFixed(1)),
  };
}

export function cleanDataset(dataset = {}) {
  const salesInput = dataset.sales ?? [];
  const inventoryInput = dataset.inventory ?? [];
  const suppliersInput = dataset.suppliers ?? [];
  const calendarInput = dataset.calendar ?? [];

  const dedupeSales = removeExactDuplicateRows(salesInput);
  const dedupeInventory = removeExactDuplicateRows(inventoryInput);
  const dedupeSuppliers = removeExactDuplicateRows(suppliersInput);
  const dedupeCalendar = removeExactDuplicateRows(calendarInput);

  const clampedInventory = clampNegativeStock(dedupeInventory.rows);
  const filledInventory = flagAndFillMissingDates(clampedInventory.rows);
  const filledSales = flagAndFillMissingDates(dedupeSales.rows);

  const stockByKey = new Map();
  filledInventory.rows.forEach((row) => {
    if (parseIsoDate(row.date)) {
      stockByKey.set(`${row.date}|${row.branch_id}|${row.product_id}`, row.stock_on_hand);
    }
  });

  const salesWithStock = filledSales.rows.map((row) => {
    if (row.stock_on_hand !== undefined) return row;
    const key = `${row.date}|${row.branch_id}|${row.product_id}`;
    return stockByKey.has(key) ? { ...row, stock_on_hand: stockByKey.get(key) } : row;
  });
  const censored = estimateCensoredDemand(salesWithStock);
  const normalizedSuppliers = normalizeSupplierNames(dedupeSuppliers.rows);

  return {
    counts: {
      duplicatesRemoved: {
        sales: dedupeSales.duplicatesRemoved,
        inventory: dedupeInventory.duplicatesRemoved,
        suppliers: dedupeSuppliers.duplicatesRemoved,
        calendar: dedupeCalendar.duplicatesRemoved,
        total:
          dedupeSales.duplicatesRemoved +
          dedupeInventory.duplicatesRemoved +
          dedupeSuppliers.duplicatesRemoved +
          dedupeCalendar.duplicatesRemoved,
      },
      missingDatesFlagged: filledSales.missingDatesFlagged + filledInventory.missingDatesFlagged,
      gapDaysFilled: filledSales.gapDaysFilled + filledInventory.gapDaysFilled,
      negativeStockClamped: clampedInventory.negativeStockClamped,
      supplierNamesNormalized: normalizedSuppliers.supplierNamesNormalized,
      censoredDemandEstimated: censored.censoredDemandEstimated,
      censoredUnitsAdded: censored.censoredUnitsAdded,
    },
    rows: {
      sales: censored.rows,
      inventory: filledInventory.rows,
      suppliers: normalizedSuppliers.rows,
      calendar: dedupeCalendar.rows,
    },
  };
}
