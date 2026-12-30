import { describe, expect, it } from 'vitest';
import { generateActions } from '../optimizer.js';
import { runScenario } from '../simulator.js';

const PRIORITY_RANK = { critical: 0, warning: 1, routine: 2 };

const costs = {
  unitCost: 20,
  price: 36,
  transferCostPerUnit: 2,
  orderCostPerOrder: 25,
};

const suppliers = [
  { supplier: 'ReliableCo', reliabilityScore: 92, leadTimeDays: 3, delayProbability: 0.1 },
  { supplier: 'BackupCo', reliabilityScore: 84, leadTimeDays: 4, delayProbability: 0.2 },
  { supplier: 'RiskyCo', reliabilityScore: 55, leadTimeDays: 5, delayProbability: 0.6 },
];

function makeBaseInputs() {
  return {
    forecasts: [
      { branch: 'B1', product: 'P1', series: Array(14).fill(20), unitCost: 10, price: 30 },
      { branch: 'B2', product: 'P1', series: Array(14).fill(10), unitCost: 10, price: 30 },
      { branch: 'B3', product: 'P2', series: Array(14).fill(20), unitCost: 10, price: 30 },
    ],
    stock: { B1: { P1: 100 }, B2: { P1: 200 }, B3: { P2: 10 } },
    calendar: Array.from({ length: 14 }, (_, index) => ({ is_festival: index === 2 })),
    weather: Array.from({ length: 14 }, (_, index) => ({ rainfall_mm: index % 4 === 0 ? 12 : 1 })),
    suppliers: [{ supplier: 'ReliableCo', reliabilityScore: 92, leadTimeDays: 3, delayProbability: 0.1 }],
    supplierOrders: [
      { qty_ordered: 100, qty_received: 100, expected_date: '2026-01-05', delivered_date: '2026-01-05' },
      { qty_ordered: 100, qty_received: 95, expected_date: '2026-01-10', delivered_date: '2026-01-11' },
    ],
    risks: {
      expiry: [{ branch: 'B2', product: 'P1', quantity: 60, expiryDate: '2026-01-08', unitCost: 10 }],
      suppliers: [],
    },
    deliveries: { 'B1|P1': { day: 3, qty: 40 } },
    today: '2026-01-01',
    costs: { unitCost: 10, price: 30, transferCostPerUnit: 2 },
  };
}

describe('generateActions', () => {
  it('sorts critical actions first, then by impactValue descending', () => {
    const forecasts = [
      { branch: 'CRITICAL', product: 'P1', series: Array(14).fill(50), leadTimeDays: 3 },
      { branch: 'WARNING', product: 'P2', series: Array(14).fill(10), leadTimeDays: 3 },
      { branch: 'HOLD', product: 'P3', series: Array(14).fill(10), leadTimeDays: 3 },
      { branch: 'EXPIRY', product: 'P4', series: Array(14).fill(30), leadTimeDays: 3 },
    ];
    const stock = {
      CRITICAL: { P1: 20 },
      WARNING: { P2: 25 },
      HOLD: { P3: 100 },
      EXPIRY: { P4: 60 },
    };
    const risks = {
      expiry: [
        { branch: 'EXPIRY', product: 'P4', atRisk: true, unsoldUnits: 40, daysToExpiry: 2, severity: 'critical', wasteValue: 800 },
      ],
    };

    const actions = generateActions({ forecasts, risks, stock, suppliers, costs });

    expect(actions.length).toBeGreaterThanOrEqual(4);
    actions.forEach((action, index) => {
      expect(action).toHaveProperty('id', `ACT-${String(index + 1).padStart(4, '0')}`);
      expect(action).toHaveProperty('status', 'pending');
      expect(['Reorder', 'Transfer', 'Discount', 'Bundle', 'Split', 'Hold']).toContain(action.type);
      expect(action).toHaveProperty('branch');
      expect(action).toHaveProperty('product');
      expect(action).toHaveProperty('quantity');
      expect(action).toHaveProperty('reason');
      expect(action).toHaveProperty('impactValue');
      expect(action).toHaveProperty('priority');
    });

    for (let index = 1; index < actions.length; index += 1) {
      const previous = actions[index - 1];
      const current = actions[index];
      expect(PRIORITY_RANK[previous.priority]).toBeLessThanOrEqual(PRIORITY_RANK[current.priority]);
      if (previous.priority === current.priority) {
        expect(previous.impactValue).toBeGreaterThanOrEqual(current.impactValue);
      }
    }

    expect(actions[0].priority).toBe('critical');
    expect(actions.filter((action) => action.priority === 'critical').length).toBe(2);
    expect(actions.find((action) => action.branch === 'CRITICAL' && action.type === 'Reorder').quantity).toBe(35);
    expect(actions.find((action) => action.branch === 'EXPIRY' && action.type === 'Discount').reason).toContain('25%');
    expect(actions.find((action) => action.branch === 'WARNING' && action.type === 'Reorder').reason).toContain('ReliableCo');
  });

  it('generates Hold when stock covers demand over the supplier lead time', () => {
    const actions = generateActions({
      forecasts: [{ branch: 'B1', product: 'P1', series: Array(14).fill(10), leadTimeDays: 3 }],
      risks: {},
      stock: { B1: { P1: 100 } },
      suppliers,
      costs,
    });

    expect(actions).toHaveLength(1);
    expect(actions[0].type).toBe('Hold');
    expect(actions[0].priority).toBe('routine');
    expect(actions[0].quantity).toBe(70);
    expect(actions[0].reason).toContain('30 units');
  });

  it('limits transfers to 70% of surplus and subtracts transfer cost from impact', () => {
    const actions = generateActions({
      forecasts: [
        { branch: 'SURPLUS', product: 'P1', series: Array(14).fill(10) },
        { branch: 'SHORT', product: 'P1', series: Array(14).fill(10) },
      ],
      risks: {},
      stock: { SURPLUS: { P1: 300 }, SHORT: { P1: 0 } },
      suppliers,
      costs,
    });

    const transfer = actions.find((action) => action.type === 'Transfer');
    expect(transfer).toBeDefined();
    expect(transfer.quantity).toBe(112); // 70% of 160 surplus units
    expect(transfer.impactValue).toBe(112 * (36 - 20 - 2));
    expect(actions.some((action) => action.type === 'Reorder')).toBe(false);
  });

  it('applies discount tiers based on days to expiry and splits high-risk reorders', () => {
    const actions = generateActions({
      forecasts: [
        { branch: 'D2', product: 'P1', series: Array(14).fill(10) },
        { branch: 'D4', product: 'P2', series: Array(14).fill(10) },
        { branch: 'D6', product: 'P3', series: Array(14).fill(10) },
        { branch: 'SPLIT', product: 'P4', series: Array(14).fill(20) },
      ],
      risks: {
        expiry: [
          { branch: 'D2', product: 'P1', atRisk: true, unsoldUnits: 20, daysToExpiry: 2, severity: 'critical', wasteValue: 400 },
          { branch: 'D4', product: 'P2', atRisk: true, unsoldUnits: 20, daysToExpiry: 4, severity: 'warning', wasteValue: 400 },
          { branch: 'D6', product: 'P3', atRisk: true, unsoldUnits: 20, daysToExpiry: 6, severity: 'warning', wasteValue: 400 },
        ],
      },
      stock: { D2: { P1: 0 }, D4: { P2: 0 }, D6: { P3: 0 }, SPLIT: { P4: 0 } },
      suppliers: [
        { supplier: 'ReliableCo', reliabilityScore: 90, leadTimeDays: 3, delayProbability: 0.55 },
        { supplier: 'BackupCo', reliabilityScore: 82, leadTimeDays: 4, delayProbability: 0.2 },
      ],
      costs,
    });

    expect(actions.find((action) => action.branch === 'D2' && action.type === 'Discount').reason).toContain('25%');
    expect(actions.find((action) => action.branch === 'D4' && action.type === 'Discount').reason).toContain('15%');
    expect(actions.find((action) => action.branch === 'D6' && action.type === 'Discount').reason).toContain('10%');
    const split = actions.find((action) => action.branch === 'SPLIT' && action.type === 'Split');
    expect(split).toBeDefined();
    expect(split.reason).toContain('ReliableCo and BackupCo');
  });
});

describe('runScenario', () => {
  it('matches the baseline when festivalChangePct is 0', () => {
    const result = runScenario(makeBaseInputs(), { festivalChangePct: 0 });
    const { baseline, deltas, ...scenarioOutput } = result;

    expect(scenarioOutput).toEqual(baseline);
    expect(deltas).toEqual({ stockoutProbability: 0, profit: 0, profitPct: 0 });
  });

  it('recalculates forecasts, risks, actions and deltas for a non-zero festival scenario', () => {
    const base = makeBaseInputs();
    const result = runScenario(base, { festivalChangePct: 30 });
    const baseline = result.baseline;

    expect(result.forecasts[0].series[2]).toBeCloseTo(baseline.forecasts[0].series[2] * 1.3, 1);
    expect(result.profit).toBeGreaterThan(baseline.profit);
    expect(result.deltas.profit).toBeCloseTo(result.profit - baseline.profit, 2);
    expect(result.deltas.stockoutProbability).toBeGreaterThanOrEqual(0);
    expect(result.actions.length).toBeGreaterThan(0);
    expect(result.risks.stockouts).toHaveLength(base.forecasts.length);
  });
});
