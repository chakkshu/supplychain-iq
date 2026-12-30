// Pure CSV import/export helpers built on PapaParse. No React imports.
import Papa from 'papaparse';
import { detectFileType, suggestColumnMapping } from './schema.js';

function emptyParseResult(errors = []) {
  return {
    rows: [],
    headers: [],
    rowCount: 0,
    detectedColumns: {},
    detectedFileType: null,
    errors,
  };
}

export function parseCsv(text, fileType) {
  const source = String(text ?? '');
  if (!source.trim()) return emptyParseResult(['Empty CSV file']);

  try {
    const result = Papa.parse(source, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
    });

    const headers = (result.meta && result.meta.fields) || [];
    const detectedFileType =
      fileType && ['sales', 'inventory', 'suppliers', 'calendar'].includes(fileType)
        ? fileType
        : detectFileType(headers);
    const detectedColumns = detectedFileType
      ? suggestColumnMapping(headers, detectedFileType)
      : {};

    return {
      rows: Array.isArray(result.data) ? result.data : [],
      headers,
      rowCount: Array.isArray(result.data) ? result.data.length : 0,
      detectedColumns,
      detectedFileType,
      errors: (result.errors || []).map((error) => `Row ${(error.row ?? 0) + 2}: ${error.message}`),
    };
  } catch (error) {
    return emptyParseResult([`CSV parse failure: ${error.message}`]);
  }
}

export function parseInventoryCsv(text) {
  let result;
  try {
    result = Papa.parse(String(text ?? ''), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    });
  } catch (error) {
    return { rows: [], errors: [`CSV parse failure: ${error.message}`] };
  }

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

export default parseCsv;
