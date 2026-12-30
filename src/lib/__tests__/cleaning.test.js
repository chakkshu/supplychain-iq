import { describe, expect, it } from 'vitest';
import {
  cleanDataset,
  clampNegativeStock,
  estimateCensoredDemand,
  flagAndFillMissingDates,
  normalizeSupplierNames,
  removeExactDuplicateRows,
} from '../cleaning.js';
import { generateSampleData } from '../../data/sampleData.js';

const day = (index) => `2026-01-${String(index + 1).padStart(2, '0')}`;

describe('removeExactDuplicateRows', () => {
  it('removes exact duplicate rows while preserving order and input', () => {
    const rows = [
      { date: day(0), branch_id: 'Branch 01', product_id: 'P01', units_sold: 10 },
      { date: day(1), branch_id: 'Branch 01', product_id: 'P01', units_sold: 12 },
      { date: day(0), branch_id: 'Branch 01', product_id: 'P01', units_sold: 10 },
    ];
    const result = removeExactDuplicateRows(rows);
    expect(result.duplicatesRemoved).toBe(1);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[1].units_sold).toBe(12);
    expect(rows).toHaveLength(3);
  });
});

describe('clampNegativeStock', () => {
  it('clamps negative stock to zero and flags affected rows', () => {
    const rows = [
      { date: day(0), stock_on_hand: -4 },
      { date: day(1), stock_on_hand: 8 },
      { date: day(2), stock_on_hand: -1 },
    ];
    const result = clampNegativeStock(rows);
    expect(result.negativeStockClamped).toBe(2);
    expect(result.rows[0].stock_on_hand).toBe(0);
    expect(result.rows[0]._flags).toContain('negative_stock_clamped');
    expect(result.rows[1].stock_on_hand).toBe(8);
    expect(rows[0].stock_on_hand).toBe(-4);
  });
});

describe('estimateCensoredDemand', () => {
  it('replaces zero-sales days with the 7-day surrounding average times 1.1', () => {
    const rows = Array.from({ length: 9 }, (_, index) => ({
      date: day(index),
      branch_id: 'Branch 01',
      product_id: 'P01',
      stock_on_hand: index === 4 ? 0 : 20,
      units_sold: index === 4 ? 0 : 10,
    }));

    const result = estimateCensoredDemand(rows);
    expect(result.censoredDemandEstimated).toBe(1);
    expect(result.censoredUnitsAdded).toBe(11);
    expect(result.rows[4].units_sold).toBe(11);
    expect(result.rows[4]._censored_adjustment).toEqual({
      original: 0,
      estimated: 11,
      basisDays: 7,
      uplift: 1.1,
    });
    expect(result.rows[4]._flags).toContain('censored_demand');
    expect(rows[4].units_sold).toBe(0);
  });

  it('leaves censored days unchanged when no non-zero neighbors exist', () => {
    const rows = [{ date: day(0), branch_id: 'B1', product_id: 'P1', stock_on_hand: 0, units_sold: 0 }];
    const result = estimateCensoredDemand(rows);
    expect(result.censoredDemandEstimated).toBe(0);
    expect(result.rows[0].units_sold).toBe(0);
  });
});

describe('supporting cleaning steps', () => {
  it('flags missing dates and fills gaps with carried stock and zero sales', () => {
    const rows = [
      { date: day(0), branch_id: 'B1', product_id: 'P1', stock_on_hand: 50, units_sold: 10 },
      { date: day(2), branch_id: 'B1', product_id: 'P1', stock_on_hand: 40, units_sold: 12 },
      { date: '', branch_id: 'B1', product_id: 'P1', stock_on_hand: 5, units_sold: 1 },
    ];
    const result = flagAndFillMissingDates(rows);
    expect(result.missingDatesFlagged).toBe(1);
    expect(result.gapDaysFilled).toBe(1);
    const gap = result.rows.find((row) => row.date === day(1));
    expect(gap.stock_on_hand).toBe(50);
    expect(gap.units_sold).toBe(0);
  });

  it('normalizes supplier name variants', () => {
    const rows = [
      { supplier: '  amul dairy ' },
      { supplier: 'AMUL DAIRY' },
      { supplier: 'Britannia' },
    ];
    const result = normalizeSupplierNames(rows);
    expect(result.supplierNamesNormalized).toBe(3);
    expect(result.rows.map((row) => row.supplier)).toEqual([
      'Amul Dairy',
      'Amul Dairy',
      'Britannia Industries',
    ]);
  });
});

describe('cleanDataset on deterministic sample data', () => {
  it('reports every fix consistently across runs', () => {
    const sample = generateSampleData({ days: 30 });
    const first = cleanDataset(sample);
    const second = cleanDataset(sample);
    expect(first.counts).toEqual(second.counts);
    expect(first.counts.duplicatesRemoved.total).toBeGreaterThan(0);
    expect(first.counts.negativeStockClamped).toBeGreaterThan(0);
    expect(first.counts.supplierNamesNormalized).toBeGreaterThan(0);
    expect(first.counts.censoredDemandEstimated).toBeGreaterThan(0);
    expect(first.counts.missingDatesFlagged).toBeGreaterThan(0);
    expect(first.counts.gapDaysFilled).toBeGreaterThan(0);
  });
});
