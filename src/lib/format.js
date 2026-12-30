// Pure display formatters. Every numeric output includes its unit.

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatQuantity(value, unit = 'units') {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Number.isInteger(safe) || unit === 'units'
    ? numberFormatter.format(Math.round(safe))
    : numberFormatter.format(Number(safe.toFixed(1)));
  return `${rounded} ${unit}`;
}

export function formatCurrency(value) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatPercent(value, decimals = 1) {
  const safe = Number.isFinite(value) ? value : 0;
  return `${(safe * 100).toFixed(decimals)}%`;
}

export function formatDays(value) {
  if (!Number.isFinite(value)) return 'No sales data';
  const rounded = Number(value.toFixed(1));
  return `${numberFormatter.format(rounded)} ${rounded === 1 ? 'day' : 'days'}`;
}

export function formatSignedQuantity(value, unit = 'units') {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe > 0 ? '+' : '';
  return `${sign}${formatQuantity(safe, unit)}`;
}
