import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDays, formatPercent, formatQuantity, formatSignedQuantity } from './format.js';
import { parseInventoryCsv, toInventoryCsv } from './csv.js';

describe('formatters', () => {
  it('always includes units with numbers', () => {
    expect(formatQuantity(1240, 'units')).toBe('1,240 units');
    expect(formatQuantity(12.46, 'kg')).toBe('12.5 kg');
    expect(formatCurrency(1234.5)).toBe('$1,235');
    expect(formatPercent(0.125)).toBe('12.5%');
    expect(formatDays(4.25)).toBe('4.3 days');
    expect(formatDays(1)).toBe('1 day');
    expect(formatDays(Number.POSITIVE_INFINITY)).toBe('No sales data');
    expect(formatSignedQuantity(12, 'units')).toBe('+12 units');
  });
});

describe('CSV helpers', () => {
  it('parses valid rows and reports invalid ones', () => {
    const csv = 'branchCode,skuCode,onHand\nBR-01,SKU-101,48\nBR-02,SKU-102,abc\n';
    const result = parseInventoryCsv(csv);
    expect(result.rows).toEqual([{ branchCode: 'BR-01', skuCode: 'SKU-101', onHand: 48 }]);
    expect(result.errors).toHaveLength(1);
  });

  it('round-trips inventory rows', () => {
    const rows = [{ branchCode: 'BR-01', skuCode: 'SKU-101', onHand: 48 }];
    expect(parseInventoryCsv(toInventoryCsv(rows)).rows).toEqual(rows);
  });
});
