// Deterministic mock dataset for 20 branches and 12 SKUs, 60 days of history.

export const HISTORY_DAYS = 60;

export const BRANCHES = [
  { id: 'BR-01', code: 'BR-01', name: 'Northgate Central', region: 'North', floorAreaM2: 3200, staffCount: 48 },
  { id: 'BR-02', code: 'BR-02', name: 'Harbor Quay', region: 'Coast', floorAreaM2: 2650, staffCount: 39 },
  { id: 'BR-03', code: 'BR-03', name: 'Ironworks Plaza', region: 'East', floorAreaM2: 4100, staffCount: 61 },
  { id: 'BR-04', code: 'BR-04', name: 'Cedar Mile', region: 'North', floorAreaM2: 2100, staffCount: 31 },
  { id: 'BR-05', code: 'BR-05', name: 'Westline Depot', region: 'West', floorAreaM2: 3800, staffCount: 55 },
  { id: 'BR-06', code: 'BR-06', name: 'Foundry Square', region: 'East', floorAreaM2: 2950, staffCount: 44 },
  { id: 'BR-07', code: 'BR-07', name: 'Riverside Market', region: 'South', floorAreaM2: 2400, staffCount: 35 },
  { id: 'BR-08', code: 'BR-08', name: 'Summit Ridge', region: 'North', floorAreaM2: 1850, staffCount: 27 },
  { id: 'BR-09', code: 'BR-09', name: 'Dockside Express', region: 'Coast', floorAreaM2: 1600, staffCount: 24 },
  { id: 'BR-10', code: 'BR-10', name: 'Mill District', region: 'West', floorAreaM2: 3400, staffCount: 50 },
  { id: 'BR-11', code: 'BR-11', name: 'Oakridge Junction', region: 'South', floorAreaM2: 2750, staffCount: 41 },
  { id: 'BR-12', code: 'BR-12', name: 'Signal Hill', region: 'East', floorAreaM2: 2250, staffCount: 33 },
  { id: 'BR-13', code: 'BR-13', name: 'Canal Row', region: 'Coast', floorAreaM2: 3050, staffCount: 45 },
  { id: 'BR-14', code: 'BR-14', name: 'Granary Cross', region: 'West', floorAreaM2: 2500, staffCount: 37 },
  { id: 'BR-15', code: 'BR-15', name: 'Beacon Heights', region: 'North', floorAreaM2: 1950, staffCount: 29 },
  { id: 'BR-16', code: 'BR-16', name: 'Southgate Yard', region: 'South', floorAreaM2: 3600, staffCount: 53 },
  { id: 'BR-17', code: 'BR-17', name: 'Copper Works', region: 'East', floorAreaM2: 2300, staffCount: 34 },
  { id: 'BR-18', code: 'BR-18', name: 'Tidewater Corner', region: 'Coast', floorAreaM2: 2050, staffCount: 30 },
  { id: 'BR-19', code: 'BR-19', name: 'Pinebelt Depot', region: 'West', floorAreaM2: 2900, staffCount: 43 },
  { id: 'BR-20', code: 'BR-20', name: 'Union Station', region: 'South', floorAreaM2: 4300, staffCount: 64 },
];

export const SKUS = [
  { code: 'SKU-101', name: 'Whole Milk 2L', category: 'Dairy', unit: 'units', unitCostUsd: 1.85, retailPriceUsd: 2.79, packSize: 6, shelfLifeDays: 7, leadTimeDays: 2, supplier: 'Valley Dairy Co-op', baseDailyDemand: 68 },
  { code: 'SKU-102', name: 'Free-Range Eggs 12pk', category: 'Dairy', unit: 'units', unitCostUsd: 3.10, retailPriceUsd: 4.49, packSize: 6, shelfLifeDays: 21, leadTimeDays: 3, supplier: 'Valley Dairy Co-op', baseDailyDemand: 42 },
  { code: 'SKU-103', name: 'Cheddar Block 500g', category: 'Dairy', unit: 'kg', unitCostUsd: 5.40, retailPriceUsd: 7.99, packSize: 2, shelfLifeDays: 30, leadTimeDays: 4, supplier: 'Northfield Creamery', baseDailyDemand: 14 },
  { code: 'SKU-104', name: 'Sourdough Loaf', category: 'Bakery', unit: 'units', unitCostUsd: 1.60, retailPriceUsd: 3.29, packSize: 12, shelfLifeDays: 4, leadTimeDays: 1, supplier: 'Hearth Bakehouse', baseDailyDemand: 55 },
  { code: 'SKU-105', name: 'Butter 250g', category: 'Dairy', unit: 'units', unitCostUsd: 2.25, retailPriceUsd: 3.49, packSize: 12, shelfLifeDays: 45, leadTimeDays: 3, supplier: 'Northfield Creamery', baseDailyDemand: 39 },
  { code: 'SKU-106', name: 'Bananas', category: 'Produce', unit: 'kg', unitCostUsd: 1.15, retailPriceUsd: 1.99, packSize: 5, shelfLifeDays: 6, leadTimeDays: 2, supplier: 'Tropic Fresh Import', baseDailyDemand: 48 },
  { code: 'SKU-107', name: 'Roma Tomatoes', category: 'Produce', unit: 'kg', unitCostUsd: 1.90, retailPriceUsd: 3.20, packSize: 5, shelfLifeDays: 8, leadTimeDays: 2, supplier: 'Tropic Fresh Import', baseDailyDemand: 26 },
  { code: 'SKU-108', name: 'Baby Spinach 200g', category: 'Produce', unit: 'units', unitCostUsd: 1.75, retailPriceUsd: 2.99, packSize: 8, shelfLifeDays: 5, leadTimeDays: 2, supplier: 'Greenbelt Growers', baseDailyDemand: 31 },
  { code: 'SKU-109', name: 'Chicken Breast', category: 'Meat', unit: 'kg', unitCostUsd: 7.20, retailPriceUsd: 10.49, packSize: 2, shelfLifeDays: 5, leadTimeDays: 3, supplier: 'Highland Poultry', baseDailyDemand: 22 },
  { code: 'SKU-110', name: 'Ground Beef 500g', category: 'Meat', unit: 'units', unitCostUsd: 4.85, retailPriceUsd: 6.99, packSize: 10, shelfLifeDays: 5, leadTimeDays: 3, supplier: 'Highland Poultry', baseDailyDemand: 34 },
  { code: 'SKU-111', name: 'Sparkling Water 12pk', category: 'Beverages', unit: 'units', unitCostUsd: 3.60, retailPriceUsd: 5.49, packSize: 4, shelfLifeDays: 180, leadTimeDays: 5, supplier: 'ClearSpring Bottling', baseDailyDemand: 46 },
  { code: 'SKU-112', name: 'Arabica Coffee 1kg', category: 'Beverages', unit: 'kg', unitCostUsd: 10.40, retailPriceUsd: 15.99, packSize: 4, shelfLifeDays: 120, leadTimeDays: 7, supplier: 'Meridian Roasters', baseDailyDemand: 11 },
];

const WEEKDAY_FACTORS = [0.88, 0.92, 0.96, 1.02, 1.12, 1.28, 1.14];

function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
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

function branchMultiplier(branch) {
  const sizeFactor = branch.floorAreaM2 / 2800;
  const regionFactor = { North: 1.05, Coast: 0.94, East: 1.12, West: 0.98, South: 1.02 }[branch.region] ?? 1;
  return sizeFactor * regionFactor;
}

export function getSalesHistory(branchId, skuCode, days = HISTORY_DAYS) {
  const branch = BRANCHES.find((item) => item.id === branchId);
  const sku = SKUS.find((item) => item.code === skuCode);
  if (!branch || !sku) return [];

  const rng = mulberry32(hashSeed(`${branchId}:${skuCode}:sales`));
  const base = sku.baseDailyDemand * branchMultiplier(branch);
  const trend = (rng() - 0.42) * 0.004;
  const noiseScale = 0.08 + rng() * 0.09;

  return Array.from({ length: days }, (_, day) => {
    const seasonal = WEEKDAY_FACTORS[day % 7];
    const drift = 1 + trend * (day - days / 2);
    const noise = 1 + (rng() * 2 - 1) * noiseScale;
    const raw = Math.max(0, base * seasonal * drift * noise);
    return sku.unit === 'kg' ? Number(raw.toFixed(1)) : Math.round(raw);
  });
}

export function getInitialStock(branchId, skuCode) {
  const sku = SKUS.find((item) => item.code === skuCode);
  if (!sku) return 0;
  const history = getSalesHistory(branchId, skuCode);
  const recent = history.slice(-14);
  const avg = recent.reduce((sum, value) => sum + value, 0) / Math.max(1, recent.length);
  const rng = mulberry32(hashSeed(`${branchId}:${skuCode}:stock`));
  const coverRatio = 0.35 + rng() * 3.6;
  const packSize = Math.max(1, sku.packSize);
  return Math.max(packSize, Math.ceil((avg * coverRatio) / packSize) * packSize);
}

export function generateInventoryRows() {
  return BRANCHES.flatMap((branch) =>
    SKUS.map((sku) => ({
      branchId: branch.id,
      branchCode: branch.code,
      skuCode: sku.code,
      onHand: getInitialStock(branch.id, sku.code),
    }))
  );
}
