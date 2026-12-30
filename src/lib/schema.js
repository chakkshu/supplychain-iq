// Expected columns and fuzzy header matching for the four SupplyChain IQ file types.

export const SCHEMAS = {
  sales: {
    label: 'Sales',
    columns: ['date', 'branch_id', 'product_id', 'units_sold', 'price'],
    aliases: {
      date: ['date', 'sale_date', 'transaction_date', 'day', 'dt'],
      branch_id: ['branch_id', 'branch', 'branch_code', 'store_id', 'store', 'branchid'],
      product_id: ['product_id', 'sku', 'sku_code', 'product', 'item_id', 'productid'],
      units_sold: ['units_sold', 'units', 'qty', 'quantity', 'sold', 'sales_qty', 'unitssold'],
      price: ['price', 'unit_price', 'selling_price', 'rate', 'mrp'],
    },
  },
  inventory: {
    label: 'Inventory',
    columns: ['date', 'branch_id', 'product_id', 'stock_on_hand', 'reorder_level', 'unit_cost', 'expiry_date'],
    aliases: {
      date: ['date', 'stock_date', 'snapshot_date', 'day', 'dt'],
      branch_id: ['branch_id', 'branch', 'branch_code', 'store_id', 'store'],
      product_id: ['product_id', 'sku', 'sku_code', 'product', 'item_id'],
      stock_on_hand: ['stock_on_hand', 'stock', 'on_hand', 'inventory', 'qty_on_hand', 'closing_stock'],
      reorder_level: ['reorder_level', 'reorder_point', 'reorder', 'min_stock', 'safety_stock'],
      unit_cost: ['unit_cost', 'cost', 'cost_price', 'purchase_price', 'unitprice'],
      expiry_date: ['expiry_date', 'expiration_date', 'expiry', 'best_before', 'use_by'],
    },
  },
  suppliers: {
    label: 'Suppliers',
    columns: [
      'po_id',
      'supplier',
      'product_id',
      'branch_id',
      'ordered_date',
      'expected_date',
      'delivered_date',
      'qty_ordered',
      'qty_received',
    ],
    aliases: {
      po_id: ['po_id', 'po', 'purchase_order', 'order_id', 'ponumber'],
      supplier: ['supplier', 'supplier_name', 'vendor', 'vendor_name', 'manufacturer'],
      product_id: ['product_id', 'sku', 'sku_code', 'product', 'item_id'],
      branch_id: ['branch_id', 'branch', 'branch_code', 'store_id', 'store'],
      ordered_date: ['ordered_date', 'order_date', 'po_date', 'created_date'],
      expected_date: ['expected_date', 'eta', 'delivery_date_expected', 'due_date'],
      delivered_date: ['delivered_date', 'receipt_date', 'received_date', 'actual_date'],
      qty_ordered: ['qty_ordered', 'ordered_qty', 'quantity_ordered', 'po_qty', 'order_qty'],
      qty_received: ['qty_received', 'received_qty', 'quantity_received', 'delivered_qty'],
    },
  },
  calendar: {
    label: 'Calendar',
    columns: ['date', 'is_festival', 'festival_name', 'is_holiday'],
    aliases: {
      date: ['date', 'calendar_date', 'day', 'dt'],
      is_festival: ['is_festival', 'festival', 'festival_flag'],
      festival_name: ['festival_name', 'festival', 'occasion', 'event_name'],
      is_holiday: ['is_holiday', 'holiday', 'holiday_flag', 'closed'],
    },
  },
};

export function normalizeHeader(header) {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function levenshteinSimilarity(left, right) {
  if (!left && !right) return 1;
  if (!left || !right) return 0;
  const a = String(left);
  const b = String(right);
  const distances = Array.from({ length: a.length + 1 }, (_, index) => [index]);
  for (let j = 0; j <= b.length; j += 1) distances[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      distances[i][j] = Math.min(
        distances[i - 1][j] + 1,
        distances[i][j - 1] + 1,
        distances[i - 1][j - 1] + cost
      );
    }
  }
  return 1 - distances[a.length][b.length] / Math.max(a.length, b.length);
}

function bestHeaderScore(header, column, aliases = []) {
  const candidates = [column, ...aliases].map(normalizeHeader);
  const normalized = normalizeHeader(header);
  let best = 0;
  candidates.forEach((candidate) => {
    if (normalized === candidate) {
      best = 1;
      return;
    }
    if (normalized.includes(candidate) || candidate.includes(normalized)) {
      best = Math.max(best, 0.85);
      return;
    }
    best = Math.max(best, levenshteinSimilarity(normalized, candidate) * 0.8);
  });
  return best;
}

export function suggestColumnMapping(headers = [], fileType = 'sales') {
  const schema = SCHEMAS[fileType];
  const mapping = {};
  if (!schema || !Array.isArray(headers) || headers.length === 0) return mapping;

  const scored = [];
  schema.columns.forEach((column) => {
    headers.forEach((header) => {
      const score = bestHeaderScore(header, column, schema.aliases[column] ?? []);
      if (score >= 0.6) scored.push({ column, header, score });
    });
  });

  scored.sort((a, b) => b.score - a.score);
  const usedHeaders = new Set();
  scored.forEach(({ column, header }) => {
    if (mapping[column] === undefined && !usedHeaders.has(header)) {
      mapping[column] = header;
      usedHeaders.add(header);
    }
  });

  schema.columns.forEach((column) => {
    if (mapping[column] === undefined) mapping[column] = null;
  });

  return mapping;
}

export function detectFileType(headers = []) {
  let bestType = null;
  let bestScore = 0;
  Object.entries(SCHEMAS).forEach(([type, schema]) => {
    const mapping = suggestColumnMapping(headers, type);
    const matched = Object.values(mapping).filter(Boolean).length;
    const score = matched / schema.columns.length;
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  });
  return bestScore >= 0.5 ? bestType : null;
}

export default SCHEMAS;
