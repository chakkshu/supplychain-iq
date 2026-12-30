import { useState } from 'react';
import { useInventory } from '../state/InventoryContext.jsx';
import { parseInventoryCsv, toInventoryCsv } from '../lib/csv.js';

export default function CsvTool() {
  const { stockRows, applyInventoryRows, lastImport, resetOverrides } = useInventory();
  const [csvText, setCsvText] = useState('');
  const [errors, setErrors] = useState([]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCsvText(await file.text());
    setErrors([]);
  };

  const handleApply = () => {
    const { rows, errors: parseErrors } = parseInventoryCsv(csvText);
    const result = applyInventoryRows(rows);
    setErrors([...parseErrors, ...result.errors]);
  };

  const handleExport = () => {
    const csv = toInventoryCsv(stockRows);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'supplychain-iq-inventory.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs uppercase text-text-secondary">
          Load CSV file
          <input type="file" accept=".csv,text/csv" onChange={handleFile} className="sr-only" />
        </label>
        <button
          type="button"
          onClick={handleExport}
          className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs uppercase text-text-primary hover:border-accent motion-safe-only"
        >
          Export current stock
        </button>
        <button
          type="button"
          onClick={() => { resetOverrides(); setErrors([]); setCsvText(''); }}
          className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-xs uppercase text-text-muted hover:border-status-warning motion-safe-only"
        >
          Reset mock stock
        </button>
      </div>

      <label htmlFor="csv-paste" className="block font-display text-sm font-semibold uppercase tracking-wider text-text-secondary">
        Paste CSV (branchCode, skuCode, onHand)
      </label>
      <textarea
        id="csv-paste"
        rows={5}
        value={csvText}
        onChange={(event) => setCsvText(event.target.value)}
        placeholder="branchCode,skuCode,onHand&#10;BR-01,SKU-101,120"
        className="w-full border border-edge bg-bg-base p-3 font-mono text-xs text-text-primary placeholder:text-text-muted focus:border-accent"
      />

      <button
        type="button"
        onClick={handleApply}
        disabled={!csvText.trim()}
        className="border border-accent bg-accent px-4 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft disabled:cursor-not-allowed disabled:border-edge disabled:bg-bg-elevated disabled:text-text-muted"
      >
        Apply stock updates
      </button>

      {lastImport && (
        <p className="font-mono text-xs text-status-okText" role="status">
          Applied {lastImport.applied} rows.
        </p>
      )}
      {errors.length > 0 && (
        <ul className="space-y-1 font-mono text-xs text-status-criticalText" role="alert">
          {errors.slice(0, 8).map((error, index) => (
            <li key={`${error}-${index}`}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
