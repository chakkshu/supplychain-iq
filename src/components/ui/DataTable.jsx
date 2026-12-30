import { useMemo, useState } from 'react';
import { formatQuantity } from '../../lib/format.js';

const SEVERITY_STRIPE = {
  critical: 'border-l-status-critical',
  warning: 'border-l-status-warning',
  ok: 'border-l-status-ok',
  overstock: 'border-l-chart-stock',
};

function renderCell(value, column) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return column.unit ? formatQuantity(value, column.unit) : String(value);
  }
  return value ?? '—';
}

export default function DataTable({ columns = [], rows = [] }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const factor = sortDirection === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor;
      return String(left ?? '').localeCompare(String(right ?? '')) * factor;
    });
  }, [columns, rows, sortKey, sortDirection]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  return (
    <div className="max-h-96 overflow-auto border border-edge">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-bg-elevated">
          <tr className="border-b border-edge">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={
                  sortKey === column.key
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                title={column.source}
                className={`p-3 font-display text-xs font-semibold uppercase tracking-widest text-text-secondary ${
                  column.align === 'right' ? 'text-right' : ''
                }`}
              >
                {column.sortable ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(column.key)}
                    className="inline-flex items-center gap-1 uppercase hover:text-primary motion-safe-only"
                  >
                    {column.header}
                    <span aria-hidden="true" className="font-mono text-accent">
                      {sortKey === column.key ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, index) => (
            <tr key={row.id ?? index} className="border-b border-edge hover:bg-bg-elevated motion-safe-only">
              {columns.map((column, colIndex) => (
                <td
                  key={column.key}
                  title={column.source}
                  className={`p-3 ${column.mono ? 'font-mono' : ''} ${
                    column.align === 'right' ? 'text-right' : ''
                  } ${colIndex === 0 ? `border-l-4 ${SEVERITY_STRIPE[row.severity] ?? 'border-l-transparent'}` : ''} ${
                    column.tone === 'critical'
                      ? 'text-status-criticalText'
                      : column.tone === 'warning'
                        ? 'text-status-warningText'
                        : 'text-text-primary'
                  }`}
                >
                  {renderCell(row[column.key], column)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
