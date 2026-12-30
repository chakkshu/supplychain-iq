import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useMemo,
  useState,
} from 'react';
import { generateSampleData } from '../data/sampleData.js';
import { cleanDataset } from '../lib/cleaning.js';
import { parseCsv } from '../lib/csv.js';
import { buildDerivedInputs, diffActions, normalizeUploadedRows, summarize, METRIC_SOURCES } from '../lib/derive.js';
import { runScenario } from '../lib/simulator.js';

const AppContext = createContext(null);

export const DEFAULT_SCENARIO = {
  festivalChangePct: 0,
  supplierDelayDays: 0,
  priceChangePct: 0,
  rainfallImpactPct: 0,
  promoIntensity: 0,
};

const EMPTY_SUMMARY = {
  kpis: [],
  actionView: [],
  activeImpact: 0,
  approvedImpact: 0,
  wasteAvoided: 0,
  serviceLevel: 100,
  branchHeatmap: [],
  stockoutRows: [],
  expiryRows: [],
  supplierRows: [],
  imbalanceRows: [],
};

function createSampleBundle() {
  const dataset = generateSampleData();
  const cleaned = cleanDataset(dataset);
  return {
    dataset,
    cleaned,
    report: {
      counts: cleaned.counts,
      source: `Deterministic sample: 20 branches, 15 products, ${dataset.historyDays} days of history`,
      generatedAt: new Date().toISOString(),
    },
    files: [
      {
        id: 'sample-sales',
        name: 'sample_sales.csv',
        type: 'sales',
        rowCount: dataset.sales.length,
        columns: Object.keys(dataset.sales[0] ?? {}),
        detectedColumns: ['date', 'branch_id', 'product_id', 'units_sold', 'price'],
        mapping: { date: 'date', branch_id: 'branch_id', product_id: 'product_id', units_sold: 'units_sold', price: 'price' },
        errors: [],
        sample: true,
      },
      {
        id: 'sample-inventory',
        name: 'sample_inventory.csv',
        type: 'inventory',
        rowCount: dataset.inventory.length,
        columns: Object.keys(dataset.inventory[0] ?? {}),
        detectedColumns: ['date', 'branch_id', 'product_id', 'stock_on_hand', 'reorder_level', 'unit_cost', 'expiry_date'],
        mapping: {},
        errors: [],
        sample: true,
      },
      {
        id: 'sample-suppliers',
        name: 'sample_supplier_orders.csv',
        type: 'suppliers',
        rowCount: dataset.suppliers.length,
        columns: Object.keys(dataset.suppliers[0] ?? {}),
        detectedColumns: ['po_id', 'supplier', 'product_id', 'branch_id', 'ordered_date', 'expected_date', 'delivered_date', 'qty_ordered', 'qty_received'],
        mapping: {},
        errors: [],
        sample: true,
      },
      {
        id: 'sample-calendar',
        name: 'sample_calendar.csv',
        type: 'calendar',
        rowCount: dataset.calendar.length,
        columns: Object.keys(dataset.calendar[0] ?? {}),
        detectedColumns: ['date', 'is_festival', 'festival_name', 'is_holiday'],
        mapping: {},
        errors: [],
        sample: true,
      },
    ],
  };
}

function readFileText(file) {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('File read failed'));
    reader.readAsText(file);
  });
}

const INITIAL = createSampleBundle();

export function AppProvider({ children }) {
  const [dataset, setDataset] = useState(INITIAL.dataset);
  const [cleaned, setCleaned] = useState(INITIAL.cleaned);
  const [cleaningReport, setCleaningReport] = useState(INITIAL.report);
  const [intakeFiles, setIntakeFiles] = useState(INITIAL.files);
  const [actionStates, setActionStates] = useState({});
  const [scenario, setScenarioState] = useState(DEFAULT_SCENARIO);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Sample dataset active · 20 branches / 15 products / 90 days');

  const deferredScenario = useDeferredValue(scenario);

  const loadSample = useCallback(() => {
    setBusy(true);
    setStatusMessage('Loading deterministic sample dataset...');
    setTimeout(() => {
      const bundle = createSampleBundle();
      setDataset(bundle.dataset);
      setCleaned(bundle.cleaned);
      setCleaningReport(bundle.report);
      setIntakeFiles(bundle.files);
      setActionStates({});
      setScenarioState(DEFAULT_SCENARIO);
      setStatusMessage(`Sample data loaded · ${bundle.dataset.sales.length} sales rows cleaned`);
      setBusy(false);
    }, 20);
  }, []);

  const loadFiles = useCallback(async (fileList = []) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return { files: [], errors: ['No files selected'] };

    setBusy(true);
    setStatusMessage(`Parsing ${files.length} CSV file${files.length === 1 ? '' : 's'}...`);
    try {
      const cards = [];
      const parsedByType = {};
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const text = await readFileText(file);
        const parse = parseCsv(text);
        const type = parse.detectedFileType ?? 'sales';
        const mapping = parse.detectedColumns ?? {};
        const normalized = normalizeUploadedRows(parse.rows, mapping);
        parsedByType[type] = [...(parsedByType[type] ?? []), ...normalized];
        cards.push({
          id: `file-${index}-${file.name}`,
          name: file.name,
          type,
          rowCount: parse.rowCount,
          columns: parse.headers,
          detectedColumns: Object.values(mapping).filter(Boolean),
          mapping,
          errors: parse.errors,
          sample: false,
        });
      }

      const base = generateSampleData();
      const merged = {
        ...base,
        sales: parsedByType.sales ?? base.sales,
        inventory: parsedByType.inventory ?? base.inventory,
        suppliers: parsedByType.suppliers ?? base.suppliers,
        calendar: parsedByType.calendar ?? base.calendar,
      };
      const nextCleaned = cleanDataset(merged);
      setDataset(merged);
      setCleaned(nextCleaned);
      setCleaningReport({
        counts: nextCleaned.counts,
        source: `${cards.length} uploaded CSV file${cards.length === 1 ? '' : 's'} + sample defaults for any missing file type`,
        generatedAt: new Date().toISOString(),
      });
      setIntakeFiles(cards);
      setActionStates({});
      setScenarioState(DEFAULT_SCENARIO);
      setStatusMessage(`Imported ${cards.length} file${cards.length === 1 ? '' : 's'} · ${cards.reduce((sum, card) => sum + card.rowCount, 0)} rows`);
      setBusy(false);
      return { files: cards, errors: cards.flatMap((card) => card.errors) };
    } catch (error) {
      setBusy(false);
      setStatusMessage(`Import failed: ${error.message}`);
      return { files: [], errors: [error.message] };
    }
  }, []);

  const approveAction = useCallback((id) => {
    setActionStates((previous) => ({ ...previous, [id]: 'approved' }));
  }, []);

  const dismissAction = useCallback((id) => {
    setActionStates((previous) => ({ ...previous, [id]: 'dismissed' }));
  }, []);

  const setScenario = useCallback((patch = {}) => {
    setScenarioState((previous) => ({ ...previous, ...patch }));
  }, []);

  const resetScenario = useCallback(() => {
    setScenarioState(DEFAULT_SCENARIO);
  }, []);

  const prepared = useMemo(() => buildDerivedInputs(dataset, cleaned), [dataset, cleaned]);

  const simulation = useMemo(
    () => runScenario(prepared.baseInputs, deferredScenario),
    [prepared, deferredScenario]
  );

  const baseline = simulation.baseline;

  const summary = useMemo(
    () => summarize(baseline, prepared.meta, actionStates),
    [baseline, prepared.meta, actionStates]
  );

  const scenarioSummary = useMemo(
    () => summarize(simulation, prepared.meta, actionStates),
    [simulation, prepared.meta, actionStates]
  );

  const changedActions = useMemo(
    () => diffActions(baseline.actions, simulation.actions),
    [baseline.actions, simulation.actions]
  );

  const value = {
    dataset,
    cleaningReport,
    intakeFiles,
    busy,
    statusMessage,
    actionStates,
    scenario,
    setScenario,
    resetScenario,
    loadSample,
    loadFiles,
    approveAction,
    dismissAction,
    meta: prepared.meta,
    baseInputs: prepared.baseInputs,
    baseline,
    simulation,
    summary,
    scenarioSummary,
    changedActions,
    sources: METRIC_SOURCES,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

export default AppContext;
