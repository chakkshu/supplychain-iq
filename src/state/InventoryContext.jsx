import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { BRANCHES, HISTORY_DAYS, SKUS, getInitialStock, getSalesHistory } from '../data/mockData.js';
import { evaluateSku, summarizeDecisions } from '../lib/forecasting.js';

const InventoryContext = createContext(null);

const rowKey = (branchId, skuCode) => `${branchId}:${skuCode}`;

export default function InventoryProvider({ children }) {
  const [selectedBranchId, setSelectedBranchId] = useState(BRANCHES[0].id);
  const [selectedSkuCode, setSelectedSkuCode] = useState(SKUS[0].code);
  const [horizonDays, setHorizonDays] = useState(14);
  const [stockOverrides, setStockOverrides] = useState({});
  const [lastImport, setLastImport] = useState(null);

  const getOnHand = useCallback(
    (branchId, skuCode) => {
      const override = stockOverrides[rowKey(branchId, skuCode)];
      return override === undefined ? getInitialStock(branchId, skuCode) : override;
    },
    [stockOverrides]
  );

  const branchDecisions = useMemo(
    () =>
      BRANCHES.map((branch) => {
        const decisions = SKUS.map((sku) =>
          evaluateSku({
            sku,
            history: getSalesHistory(branch.id, sku.code, HISTORY_DAYS),
            onHand: getOnHand(branch.id, sku.code),
            horizonDays,
          })
        );
        return {
          branch,
          decisions,
          summary: summarizeDecisions(decisions),
        };
      }),
    [getOnHand, horizonDays]
  );

  const selectedBranch = useMemo(
    () => BRANCHES.find((branch) => branch.id === selectedBranchId) ?? BRANCHES[0],
    [selectedBranchId]
  );

  const selectedBranchData = useMemo(
    () => branchDecisions.find((entry) => entry.branch.id === selectedBranch.id) ?? branchDecisions[0],
    [branchDecisions, selectedBranch.id]
  );

  const chainSummary = useMemo(
    () => summarizeDecisions(branchDecisions.flatMap((entry) => entry.decisions)),
    [branchDecisions]
  );

  const selectedSku = useMemo(
    () => SKUS.find((sku) => sku.code === selectedSkuCode) ?? SKUS[0],
    [selectedSkuCode]
  );

  const selectedSkuHistory = useMemo(
    () => getSalesHistory(selectedBranch.id, selectedSku.code, HISTORY_DAYS),
    [selectedBranch.id, selectedSku.code]
  );

  const stockRows = useMemo(
    () =>
      BRANCHES.flatMap((branch) =>
        SKUS.map((sku) => ({
          branchCode: branch.code,
          skuCode: sku.code,
          onHand: getOnHand(branch.id, sku.code),
        }))
      ),
    [getOnHand]
  );

  const selectBranch = useCallback((branchId) => setSelectedBranchId(branchId), []);
  const selectSku = useCallback((skuCode) => setSelectedSkuCode(skuCode), []);
  const changeHorizonDays = useCallback((days) => setHorizonDays(Math.max(7, Math.min(30, Number(days) || 14))), []);

  const setStock = useCallback((branchId, skuCode, onHand) => {
    const safe = Math.max(0, Math.round(Number(onHand) || 0));
    setStockOverrides((previous) => ({ ...previous, [rowKey(branchId, skuCode)]: safe }));
  }, []);

  const applyInventoryRows = useCallback(
    (rows) => {
      const branchByCode = new Map(BRANCHES.map((branch) => [branch.code, branch.id]));
      const validSkus = new Set(SKUS.map((sku) => sku.code));
      const next = { ...stockOverrides };
      let applied = 0;
      const errors = [];

      rows.forEach((row) => {
        const branchId = branchByCode.get(row.branchCode);
        if (!branchId || !validSkus.has(row.skuCode)) {
          errors.push(`Unknown branch ${row.branchCode} or SKU ${row.skuCode}`);
          return;
        }
        next[rowKey(branchId, row.skuCode)] = Math.max(0, Math.round(row.onHand));
        applied += 1;
      });

      setStockOverrides(next);
      setLastImport({ applied, errors, at: new Date().toISOString() });
      return { applied, errors };
    },
    [stockOverrides]
  );

  const resetOverrides = useCallback(() => {
    setStockOverrides({});
    setLastImport(null);
  }, []);

  const value = {
    branches: BRANCHES,
    skus: SKUS,
    historyDays: HISTORY_DAYS,
    selectedBranchId,
    selectedBranch,
    selectedBranchData,
    selectedSkuCode,
    selectedSku,
    selectedSkuHistory,
    horizonDays,
    branchDecisions,
    chainSummary,
    lastImport,
    stockRows,
    getOnHand,
    selectBranch,
    selectSku,
    changeHorizonDays,
    setStock,
    applyInventoryRows,
    resetOverrides,
  };

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) throw new Error('useInventory must be used inside InventoryProvider');
  return context;
}
