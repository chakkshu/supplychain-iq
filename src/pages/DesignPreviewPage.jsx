import ActionCard from '../components/ui/ActionCard.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import KPICard from '../components/ui/KPICard.jsx';
import Panel from '../components/ui/Panel.jsx';
import RadialGauge from '../components/ui/RadialGauge.jsx';
import StatusLED from '../components/ui/StatusLED.jsx';
import AppShell from '../components/layout/AppShell.jsx';

const SAMPLE_ACTIONS = [
  {
    ticketCode: 'ACT-401',
    type: 'Reorder',
    title: 'Replenish Whole Milk 2L',
    detail: 'BR-01 / Northgate Central — projected stockout in 2 days.',
    impact: 4230,
    impactUnit: 'USD',
  },
  {
    ticketCode: 'ACT-402',
    type: 'Transfer',
    title: 'Move Sourdough Loaf surplus',
    detail: 'BR-08 / Summit Ridge → BR-03 / Ironworks Plaza.',
    impact: 18,
    impactUnit: 'units',
  },
  {
    ticketCode: 'ACT-403',
    type: 'Hold',
    title: 'Pause Bananas shipment',
    detail: 'BR-13 / Canal Row — 31 days cover exceeds shelf life risk.',
    impact: 960,
    impactUnit: 'USD',
  },
];

const TABLE_COLUMNS = [
  { key: 'sku', header: 'SKU' },
  { key: 'branch', header: 'Branch' },
  { key: 'onHand', header: 'On hand', align: 'right', mono: true },
  { key: 'daysCover', header: 'Cover', align: 'right', mono: true },
  { key: 'orderQty', header: 'Order qty', align: 'right', mono: true },
  { key: 'status', header: 'Status', mono: true },
];

const TABLE_ROWS = [
  { id: '1', severity: 'critical', sku: 'SKU-101 / Whole Milk 2L', branch: 'BR-01', onHand: '24 units', daysCover: '1.2 days', orderQty: '180 units', status: 'CRITICAL' },
  { id: '2', severity: 'warning', sku: 'SKU-104 / Sourdough Loaf', branch: 'BR-06', onHand: '96 units', daysCover: '3.4 days', orderQty: '72 units', status: 'WARNING' },
  { id: '3', severity: 'ok', sku: 'SKU-109 / Chicken Breast', branch: 'BR-12', onHand: '84.5 kg', daysCover: '8.6 days', orderQty: '0 kg', status: 'OK' },
  { id: '4', severity: 'overstock', sku: 'SKU-111 / Sparkling Water 12pk', branch: 'BR-19', onHand: '640 units', daysCover: '42.0 days', orderQty: '0 units', status: 'OVERSTOCK' },
];

export default function DesignPreviewPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="border-b border-edge pb-4">
          <div className="font-mono text-xs uppercase tracking-widest text-accent">DESIGN SYSTEM / COMPONENT PREVIEW</div>
          <h2 className="font-display text-4xl font-bold uppercase tracking-wide text-primary">Design Preview</h2>
          <p className="mt-1 text-sm text-text-secondary">Sample values across every industrial control-room component.</p>
        </div>

        <Panel title="KPI Cards" code="UI-01" subtitle="Count-up values, delta arrows, and optional sparklines">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KPICard
              label="Units on hand"
              value={18420}
              unit="units"
              delta={4.2}
              tone="default"
              sparkline={[32, 38, 35, 41, 44, 47, 52]}
            />
            <KPICard
              label="Critical alerts"
              value={18}
              unit="SKUs"
              delta={-12.5}
              tone="critical"
              sparkline={[28, 26, 24, 22, 21, 19, 18]}
            />
            <KPICard
              label="Suggested order"
              value={42300}
              unit="USD"
              delta={8.1}
              tone="accent"
            />
            <KPICard
              label="Forecast accuracy"
              value={93.4}
              unit="%"
              delta={1.6}
              tone="ok"
              sparkline={[86, 88, 89, 90, 91, 92, 93.4]}
            />
          </div>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Radial Gauge" code="UI-02" hazard>
            <div className="flex flex-wrap items-center justify-around gap-6">
              <RadialGauge value={82} label="Network health" />
              <RadialGauge value={38} label="Risk exposure" />
            </div>
          </Panel>

          <Panel title="Status LEDs" code="UI-03" subtitle="Critical pulses unless reduced motion is enabled">
            <div className="flex flex-wrap gap-6 py-8">
              <StatusLED state="ok" label="OK" />
              <StatusLED state="warning" label="Warning" />
              <StatusLED state="critical" label="Critical" />
              <StatusLED state="offline" label="Offline" />
            </div>
          </Panel>
        </div>

        <Panel title="Action Queue Tickets" code="UI-04" subtitle="Perforated edge, type badge, impact estimate">
          <div className="grid gap-4 xl:grid-cols-2">
            {SAMPLE_ACTIONS.map((action) => (
              <ActionCard
                key={action.ticketCode}
                action={action}
                onApprove={() => {}}
                onDismiss={() => {}}
              />
            ))}
          </div>
        </Panel>

        <Panel title="Sortable Data Table" code="UI-05" subtitle="Sticky header, severity stripe, horizontal scroll">
          <DataTable columns={TABLE_COLUMNS} rows={TABLE_ROWS} />
        </Panel>
      </div>
    </AppShell>
  );
}
