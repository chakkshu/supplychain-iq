// Deterministic seeded sample dataset for SupplyChain IQ (20 branches, 15 products, 90 days).

export const START_DATE = '2026-01-01';
export const HISTORY_DAYS = 90;

export const BRANCHES = Array.from({ length: 20 }, (_, index) =>
  `Branch ${String(index + 1).padStart(2, '0')}`
);

export const PRODUCTS = [
  { product_id: 'P01', name: 'milk', baseDemand: 68, price: 64, unitCost: 48, shelfLifeDays: 4 },
  { product_id: 'P02', name: 'curd', baseDemand: 42, price: 45, unitCost: 32, shelfLifeDays: 6 },
  { product_id: 'P03', name: 'bread', baseDemand: 58, price: 40, unitCost: 27, shelfLifeDays: 3 },
  { product_id: 'P04', name: 'butter', baseDemand: 34, price: 58, unitCost: 42, shelfLifeDays: 30 },
  { product_id: 'P05', name: 'paneer', baseDemand: 26, price: 92, unitCost: 68, shelfLifeDays: 7 },
  { product_id: 'P06', name: 'eggs', baseDemand: 54, price: 78, unitCost: 59, shelfLifeDays: 14 },
  { product_id: 'P07', name: 'rice', baseDemand: 31, price: 135, unitCost: 102, shelfLifeDays: 180 },
  { product_id: 'P08', name: 'atta', baseDemand: 38, price: 112, unitCost: 84, shelfLifeDays: 120 },
  { product_id: 'P09', name: 'sugar', baseDemand: 29, price: 52, unitCost: 39, shelfLifeDays: 240 },
  { product_id: 'P10', name: 'tea', baseDemand: 24, price: 185, unitCost: 138, shelfLifeDays: 240 },
  { product_id: 'P11', name: 'biscuits', baseDemand: 47, price: 36, unitCost: 24, shelfLifeDays: 90 },
  { product_id: 'P12', name: 'juice', baseDemand: 33, price: 85, unitCost: 61, shelfLifeDays: 30 },
  { product_id: 'P13', name: 'yogurt', baseDemand: 39, price: 38, unitCost: 26, shelfLifeDays: 10 },
  { product_id: 'P14', name: 'cheese', baseDemand: 21, price: 145, unitCost: 108, shelfLifeDays: 45 },
  { product_id: 'P15', name: 'cooking oil', baseDemand: 27, price: 168, unitCost: 129, shelfLifeDays: 180 },
];

export const SUPPLIERS = ['Amul Dairy', 'Britannia Industries', 'Parle Products', 'ITC Limited'];

export const SUPPLIER_VARIANTS = [
  'amul dairy',
  'AMUL DAIRY ',
  'Amul-Dairy',
  'Britannia',
  'britannia industries',
  'Parle',
  'parle products',
  'itc',
  'ITC Ltd',
];

export const FESTIVALS = [
  { date: '2026-01-14', festival_name: 'Makar Sankranti', is_holiday: 1 },
  { date: '2026-01-26', festival_name: 'Republic Day', is_holiday: 1 },
  { date: '2026-02-14', festival_name: 'Valentine Day', is_holiday: 0 },
  { date: '2026-03-04', festival_name: 'Holi', is_holiday: 1 },
  { date: '2026-03-20', festival_name: 'Eid', is_holiday: 1 },
];

const WEEKDAY_FACTORS = [1.04, 0.88, 0.9, 0.94, 1.0, 1.16, 1.28];

function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function addIsoDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function generateSampleData({ days = HISTORY_DAYS } = {}) {
  const horizon = Math.max(1, Math.floor(days));
  const festivalByDate = new Map(FESTIVALS.map((entry) => [entry.date, entry]));
  const sales = [];
  const inventory = [];
  const suppliers = [];

  for (let branchIndex = 0; branchIndex < BRANCHES.length; branchIndex += 1) {
    const branchId = BRANCHES[branchIndex];
    const branchFactor = 0.78 + ((branchIndex * 7) % 11) / 14;

    for (let productIndex = 0; productIndex < PRODUCTS.length; productIndex += 1) {
      const product = PRODUCTS[productIndex];
      const rng = mulberry32(hashSeed(`sciq:${branchIndex}:${productIndex}`));
      const reorderLevel = Math.round(product.baseDemand * 1.6);
      let stock = Math.round(reorderLevel * (1.4 + rng() * 2.4));

      for (let day = 0; day < horizon; day += 1) {
        const date = addIsoDays(START_DATE, day);
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        const festival = festivalByDate.get(date);
        const seasonal = WEEKDAY_FACTORS[weekday] * (festival ? 1.32 : 1) * (0.86 + rng() * 0.28);
        let unitsSold = Math.max(0, Math.round(product.baseDemand * branchFactor * seasonal));
        const price = Number((product.price * (0.96 + rng() * 0.08)).toFixed(2));

        // Deliberate censored demand: zero stock and zero recorded sales.
        const censored = (branchIndex * 37 + productIndex * 29 + day * 17) % 613 === 0;
        if (censored) {
          stock = 0;
          unitsSold = 0;
        } else {
          if (stock < reorderLevel) stock += Math.round(reorderLevel * (1.3 + rng() * 1.4));
          stock = Math.max(0, stock - unitsSold);
        }

        const stockOnHand = censored ? 0 : stock;

        // Deliberate missing rows to create date gaps.
        const skipInventory = (branchIndex * 41 + productIndex * 31 + day * 7) % 733 === 0;
        const skipSales = (branchIndex * 53 + productIndex * 19 + day * 11) % 809 === 0;
        const negativeStock = (branchIndex * 13 + productIndex * 7 + day * 3) % 389 === 0;

        if (!skipSales) {
          sales.push({
            date,
            branch_id: branchId,
            product_id: product.product_id,
            units_sold: unitsSold,
            price,
          });
        }
        if (!skipInventory) {
          inventory.push({
            date,
            branch_id: branchId,
            product_id: product.product_id,
            stock_on_hand: negativeStock ? -(1 + ((branchIndex + day) % 4)) : stockOnHand,
            reorder_level: reorderLevel,
            unit_cost: product.unitCost,
            expiry_date: addIsoDays(date, product.shelfLifeDays),
          });
        }
      }
    }
  }

  // Deliberate exact duplicate rows.
  for (let index = 0; index < 24; index += 1) sales.push({ ...sales[index * 7] });
  for (let index = 0; index < 20; index += 1) inventory.push({ ...inventory[index * 9] });

  // Deliberate rows with missing or unparseable dates.
  sales.push({ date: '', branch_id: BRANCHES[0], product_id: 'P01', units_sold: 12, price: 64 });
  inventory.push({ date: 'not-a-date', branch_id: BRANCHES[0], product_id: 'P02', stock_on_hand: 40, reorder_level: 60, unit_cost: 32, expiry_date: '2026-06-01' });

  // Supplier purchase orders with deliberate name variants.
  let poCounter = 1;
  for (let branchIndex = 0; branchIndex < BRANCHES.length; branchIndex += 1) {
    for (let productIndex = 0; productIndex < PRODUCTS.length; productIndex += 1) {
      const rng = mulberry32(hashSeed(`po:${branchIndex}:${productIndex}`));
      const orderedDay = Math.floor(rng() * Math.max(1, horizon - 12));
      const expectedDay = Math.min(horizon - 1, orderedDay + 3 + Math.floor(rng() * 5));
      const deliveredDay = Math.min(horizon - 1, expectedDay + Math.floor(rng() * 3));
      const supplierIndex = productIndex % SUPPLIERS.length;
      const variant = SUPPLIER_VARIANTS[(branchIndex + productIndex) % SUPPLIER_VARIANTS.length];
      const useVariant = poCounter % 7 === 0;
      const qtyOrdered = 40 + Math.floor(rng() * 160);

      suppliers.push({
        po_id: `PO-${String(poCounter).padStart(4, '0')}`,
        supplier: useVariant ? variant : SUPPLIERS[supplierIndex],
        product_id: PRODUCTS[productIndex].product_id,
        branch_id: BRANCHES[branchIndex],
        ordered_date: addIsoDays(START_DATE, orderedDay),
        expected_date: addIsoDays(START_DATE, expectedDay),
        delivered_date: addIsoDays(START_DATE, deliveredDay),
        qty_ordered: qtyOrdered,
        qty_received: Math.max(0, qtyOrdered - Math.floor(rng() * 8)),
      });
      poCounter += 1;
    }
  }

  const calendar = Array.from({ length: horizon }, (_, day) => {
    const date = addIsoDays(START_DATE, day);
    const festival = festivalByDate.get(date);
    return {
      date,
      is_festival: festival ? 1 : 0,
      festival_name: festival ? festival.festival_name : '',
      is_holiday: festival ? festival.is_holiday : 0,
    };
  });
  calendar.push({ ...calendar[0] });

  const weather = Array.from({ length: horizon }, (_, day) => {
    const date = addIsoDays(START_DATE, day);
    const rng = mulberry32(hashSeed(`weather:${day}`));
    return {
      date,
      temperature_c: Number((21 + rng() * 14).toFixed(1)),
      rainfall_mm: Number((rng() * 18).toFixed(1)),
      humidity_pct: Math.round(42 + rng() * 45),
    };
  });

  return {
    sales,
    inventory,
    suppliers,
    calendar,
    weather,
    branches: BRANCHES,
    products: PRODUCTS,
    supplierNames: SUPPLIERS,
    festivals: FESTIVALS,
    startDate: START_DATE,
    historyDays: horizon,
  };
}

export default generateSampleData;
