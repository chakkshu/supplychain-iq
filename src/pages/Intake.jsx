import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import Panel from '../components/ui/Panel.jsx';
import { SCHEMAS } from '../lib/schema.js';
import { useApp } from '../store/AppContext.jsx';

const STEPS = ['Upload', 'Map Columns', 'Run Analysis', 'Results'];
const PIPELINE = [
  { label: 'Cleaning', source: 'Remove duplicate rows, flag bad dates, fill gaps, clamp negative stock.' },
  { label: 'Estimating hidden demand', source: 'Recover censored demand where stock was zero and sales were unrecorded.' },
  { label: 'Forecasting', source: 'Fit Holt-Winters or seasonal-naive models with learned festival uplift.' },
  { label: 'Detecting risks', source: 'Score stockout, expiry, supplier reliability, and branch imbalance.' },
  { label: 'Optimizing', source: 'Generate prioritized Reorder, Transfer, Discount, Bundle, Split, and Hold actions.' },
];

const FILE_TYPE_LABEL = {
  sales: 'Sales',
  inventory: 'Inventory',
  suppliers: 'Suppliers',
  calendar: 'Calendar',
};

export default function Intake() {
  const {
    loadSample,
    loadFiles,
    intakeFiles,
    cleaningReport,
    busy,
    statusMessage,
    summary,
  } = useApp();
  const reducedMotion = useReducedMotion();
  const inputRef = useRef(null);
  const [step, setStep] = useState(0);
  const [selectedFileId, setSelectedFileId] = useState(intakeFiles[0]?.id ?? null);
  const [mappingOverrides, setMappingOverrides] = useState({});
  const [dragging, setDragging] = useState(false);
  const [uploadErrors, setUploadErrors] = useState([]);

  const selectedFile = intakeFiles.find((file) => file.id === selectedFileId) ?? intakeFiles[0] ?? null;
  const schema = selectedFile ? SCHEMAS[selectedFile.type] : null;
  const activeMapping = selectedFile
    ? { ...(selectedFile.mapping ?? {}), ...(mappingOverrides[selectedFile.id] ?? {}) }
    : {};

  const handleFiles = async (files) => {
    const result = await loadFiles(files);
    setUploadErrors(result.errors ?? []);
    setSelectedFileId(result.files[0]?.id ?? null);
    setStep(1);
  };

  const handleSample = () => {
    loadSample();
    setStep(3);
  };

  const counts = cleaningReport?.counts ?? {};
  const countRows = [
    { label: 'Duplicates removed', value: counts.duplicatesRemoved?.total ?? 0, unit: 'rows', source: 'Exact duplicate rows dropped from sales, inventory, supplier, and calendar CSVs.' },
    { label: 'Missing dates flagged', value: counts.missingDatesFlagged ?? 0, unit: 'rows', source: 'Rows with unparseable or empty date fields flagged during cleaning.' },
    { label: 'Gap days filled', value: counts.gapDaysFilled ?? 0, unit: 'days', source: 'Missing calendar days inserted between first and last observation per branch-product.' },
    { label: 'Negative stock clamped', value: counts.negativeStockClamped ?? 0, unit: 'rows', source: 'Negative stock_on_hand values clamped to 0 units.' },
    { label: 'Supplier names normalized', value: counts.supplierNamesNormalized ?? 0, unit: 'rows', source: 'Supplier name variants mapped to canonical supplier names.' },
    { label: 'Censored demand estimated', value: counts.censoredDemandEstimated ?? 0, unit: 'rows', source: 'Zero-stock zero-sales rows estimated from neighboring demand with a 1.1x uplift.' },
    { label: 'Censored units added', value: counts.censoredUnitsAdded ?? 0, unit: 'units', source: 'Total units added back to sales from censored-demand estimation.' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs uppercase tracking-widest text-accent">02 / DATA INTAKE PIPELINE</div>
        <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Ingest &amp; Clean</h2>
        <p className="mt-1 text-sm text-text-secondary">{cleaningReport?.source ?? statusMessage}</p>
      </div>

      <ol className="grid grid-cols-2 gap-2 md:grid-cols-4" aria-label="Intake steps">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(index)}
              aria-current={step === index ? 'step' : undefined}
              className={`flex w-full items-center gap-3 border-l-2 px-3 py-3 text-left font-display text-sm font-semibold uppercase tracking-wider motion-safe-only ${
                step === index
                  ? 'border-accent bg-bg-elevated text-primary'
                  : index < step
                    ? 'border-status-ok bg-bg-surface text-text-secondary'
                    : 'border-edge bg-bg-surface text-text-muted hover:text-primary'
              }`}
            >
              <span className="font-mono text-xs text-accent">{String(index + 1).padStart(2, '0')}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <Panel title="Upload CSV files" code="IN-01" subtitle="Sales, inventory, supplier orders, and festival calendar">
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              handleFiles(event.dataTransfer.files);
            }}
            className={`flex flex-col items-center justify-center border-2 border-dashed px-6 py-12 text-center motion-safe-only ${
              dragging ? 'border-accent bg-accent-wash' : 'border-edge bg-bg-base'
            }`}
          >
            <div className="font-mono text-xs uppercase tracking-widest text-accent">DROP CSV FILES HERE</div>
            <p className="mt-2 text-sm text-text-secondary">Headers are auto-detected and mapped in step 2.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="border border-accent bg-accent px-5 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft motion-safe-only"
              >
                Choose files
              </button>
              <button
                type="button"
                onClick={handleSample}
                disabled={busy}
                className="border border-edge bg-bg-elevated px-5 py-2 font-mono text-xs uppercase text-text-primary hover:border-accent motion-safe-only disabled:opacity-60"
              >
                {busy ? 'Loading sample data...' : 'Load sample data'}
              </button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              multiple
              className="sr-only"
              aria-label="Upload CSV files"
              onChange={(event) => handleFiles(event.target.files)}
            />
          </div>

          {uploadErrors.length > 0 && (
            <div role="alert" className="mt-3 border-l-2 border-status-critical bg-status-criticalWash p-3 font-mono text-xs text-status-criticalText">
              {uploadErrors.slice(0, 3).join(' | ')}
            </div>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {intakeFiles.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => { setSelectedFileId(file.id); setStep(1); }}
                className="border border-edge bg-bg-elevated p-3 text-left hover:border-accent motion-safe-only"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-xs font-bold text-text-primary">{file.name}</span>
                  <span className="border border-accent px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                    {FILE_TYPE_LABEL[file.type] ?? file.type}
                  </span>
                </div>
                <div className="mt-2">
                  <InfoNumber value={file.rowCount} unit="rows" source="Number of parsed data rows in this CSV file." className="font-mono text-sm text-text-secondary" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {file.columns.slice(0, 7).map((column) => (
                    <span key={column} className="border border-edge bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
                      {column}
                    </span>
                  ))}
                  {file.columns.length > 7 && (
                    <span className="font-mono text-[10px] text-text-muted">+{file.columns.length - 7} more</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </Panel>
      )}

      {step === 1 && (
        <Panel title="Map columns" code="IN-02" subtitle="Auto-detected mappings can be overridden per file">
          <div className="flex flex-wrap gap-2">
            {intakeFiles.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedFileId(file.id)}
                className={`border px-3 py-2 font-mono text-xs uppercase motion-safe-only ${
                  selectedFile?.id === file.id
                    ? 'border-accent bg-accent-wash text-accent'
                    : 'border-edge bg-bg-elevated text-text-secondary hover:text-primary'
                }`}
              >
                {file.name}
              </button>
            ))}
          </div>

          {selectedFile && schema && (
            <div className="mt-5 overflow-x-auto border border-edge">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead className="bg-bg-elevated">
                  <tr className="border-b border-edge font-display text-xs uppercase tracking-widest text-text-secondary">
                    <th className="p-3">Expected field</th>
                    <th className="p-3">Detected CSV column</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {schema.columns.map((column) => {
                    const mapped = activeMapping[column];
                    return (
                      <tr key={column} className="border-b border-edge">
                        <td className="p-3 font-mono text-xs text-text-primary">{column}</td>
                        <td className="p-3">
                          <label className="sr-only" htmlFor={`map-${selectedFile.id}-${column}`}>
                            {`Map ${column} for ${selectedFile.name}`}
                          </label>
                          <select
                            id={`map-${selectedFile.id}-${column}`}
                            value={mapped ?? ''}
                            onChange={(event) =>
                              setMappingOverrides((previous) => ({
                                ...previous,
                                [selectedFile.id]: {
                                  ...(previous[selectedFile.id] ?? {}),
                                  [column]: event.target.value || null,
                                },
                              }))
                            }
                            className="w-full border border-edge bg-bg-base px-2 py-1.5 font-mono text-xs text-text-primary focus:border-accent"
                          >
                            <option value="">— Not mapped —</option>
                            {selectedFile.columns.map((header) => (
                              <option key={header} value={header}>{header}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 font-mono text-xs">
                          <span className={mapped ? 'text-status-okText' : 'text-status-warningText'}>
                            {mapped ? 'AUTO-MATCHED' : 'REQUIRED / OPTIONAL'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="border border-accent bg-accent px-5 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft motion-safe-only"
            >
              Run analysis →
            </button>
            <button
              type="button"
              onClick={() => setStep(0)}
              className="border border-edge bg-bg-elevated px-5 py-2 font-mono text-xs uppercase text-text-secondary hover:text-primary"
            >
              Back to upload
            </button>
          </div>
        </Panel>
      )}

      {(step === 2 || step === 3) && (
        <Panel title="Analysis pipeline" code="IN-03" subtitle="Five deterministic stages executed in the browser">
          <ol className="space-y-3">
            {PIPELINE.map((stage, index) => {
              const complete = step === 3 || !busy;
              return (
                <li key={stage.label} className="border border-edge bg-bg-elevated p-3" title={stage.source}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={`inline-block h-2.5 w-2.5 rounded-full ${complete ? 'bg-status-ok' : 'bg-status-warning'}`} />
                      <span className="font-display text-base font-semibold uppercase tracking-wider text-primary">
                        {stage.label}
                      </span>
                    </div>
                    <span className="font-mono text-xs uppercase text-text-muted">
                      {complete ? 'COMPLETE' : 'RUNNING'}
                    </span>
                  </div>
                  <motion.div
                    className={`mt-2 h-1 ${complete ? 'bg-status-ok' : 'bg-accent'}`}
                    initial={{ width: reducedMotion ? '100%' : '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: reducedMotion ? 0 : 0.45 + index * 0.12, ease: 'easeOut' }}
                  />
                </li>
              );
            })}
          </ol>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="border border-accent bg-accent px-5 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft motion-safe-only"
            >
              View cleaning results →
            </button>
            <button
              type="button"
              onClick={handleSample}
              disabled={busy}
              className="border border-edge bg-bg-elevated px-5 py-2 font-mono text-xs uppercase text-text-primary hover:border-accent motion-safe-only disabled:opacity-60"
            >
              Reload sample data
            </button>
          </div>
        </Panel>
      )}

      {step === 3 && (
        <Panel title="Cleaning report" code="IN-04" subtitle={cleaningReport?.source ?? statusMessage}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {countRows.map((row) => (
              <div key={row.label} className="border-l-2 border-accent bg-bg-elevated p-3" title={row.source}>
                <div className="font-display text-xs uppercase tracking-widest text-text-muted">{row.label} ⓘ</div>
                <div className="mt-1 text-xl font-bold">
                  <InfoNumber value={row.value} unit={row.unit} source={row.source} />
                </div>
              </div>
            ))}
          </div>
          {summary.kpis[0] && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-edge pt-4">
              <InfoNumber
                value={summary.kpis[0].value}
                unit={summary.kpis[0].unit}
                source={summary.kpis[0].source}
                className="font-mono text-sm text-text-primary"
              />
              <Link
                to="/dashboard"
                className="border border-accent bg-accent px-5 py-2 font-mono text-xs font-bold uppercase text-text-inverse hover:bg-accent-soft motion-safe-only"
              >
                Open Control Tower →
              </Link>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
