// Pure CSV import/export helpers built on PapaParse. No React imports.
import Papa from 'papaparse';

export function parseInventoryCsv(text) {
  const result = Papa.parse(String(text ?? ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const rows = [];
  const errors = [];

  result.data.forEach((raw, index) => {
    const branchCode = String(raw.branchcode ?? raw.branch ?? '').trim();
    const skuCode = String(raw.skucode ?? raw.sku ?? '').trim();
    const onHand = Number(raw.onhand ?? raw.stock ?? '');
    if (!branchCode || !skuCode || !Number.isFinite(onHand) || onHand < 0) {
      errors.push(`Row ${index + 2}: invalid branch, SKU, or stock quantity`);
      return;
    }
    rows.push({ branchCode, skuCode, onHand: Math.round(onHand) });
  });

  result.errors.forEach((error) => {
    errors.push(`Row ${(error.row ?? 0) + 2}: ${error.message}`);
  });

  return { rows, errors };
}

export function toInventoryCsv(rows = []) {
  return Papa.unparse(
    rows.map((row) => ({
      branchCode: row.branchCode,
      skuCode: row.skuCode,
      onHand: row.onHand,
    }))
  );
}
