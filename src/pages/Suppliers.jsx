import KPICard from '../components/ui/KPICard.jsx';
import InfoNumber from '../components/ui/InfoNumber.jsx';
import Panel from '../components/ui/Panel.jsx';
import RadialGauge from '../components/ui/RadialGauge.jsx';
import { useApp } from '../store/AppContext.jsx';

export default function Suppliers() {
  const { summary, sources } = useApp();
  const rows = summary.supplierRows.map((row) => ({
    ...row,
    onTimePct: Number((row.onTimeRate * 100).toFixed(1)),
    fillPct: Number((row.fillRate * 100).toFixed(1)),
  }));

  const avg = (key) => rows.length > 0
    ? Number((rows.reduce((sum, row) => sum + row[key], 0) / rows.length).toFixed(1))
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs uppercase tracking-widest text-accent">07 / SUPPLIER SCORECARDS</div>
        <h2 className="mt-1 font-display text-4xl font-bold uppercase tracking-wide text-primary">Vendor Reliability</h2>
        <p className="mt-1 text-sm text-text-secondary">Scores use normalized purchase order history from the active dataset.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard label="Mean on-time rate" value={avg('onTimePct')} unit="%" tone="ok" source={sources.onTimeRate} />
        <KPICard label="Mean fill rate" value={avg('fillPct')} unit="%" tone="accent" source={sources.fillRate} />
        <KPICard label="Mean delay" value={avg('averageDelayDays')} unit="days" tone="warning" source={sources.averageDelayDays} />
        <KPICard label="Mean reliability" value={avg('reliabilityScore')} unit="%" tone="ok" source={sources.reliabilityScore} />
      </div>

      <Panel title="Supplier scorecard" code="SP-01" subtitle="Hover or focus any metric for its calculation source · scroll horizontally on mobile">
        <div className="overflow-x-auto border border-edge">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-bg-elevated font-display text-xs uppercase tracking-widest text-text-secondary">
              <tr className="border-b border-edge">
                <th className="p-3">Supplier</th>
                <th className="p-3 text-right" title={sources.onTimeRate}>On-time rate</th>
                <th className="p-3 text-right" title={sources.fillRate}>Fill rate</th>
                <th className="p-3 text-right" title={sources.averageDelayDays}>Average delay</th>
                <th className="p-3 text-right" title={sources.delayStdDev}>Delay σ</th>
                <th className="p-3 text-right" title="Total purchase orders in the cleaned dataset.">Orders</th>
                <th className="p-3 text-center" title={sources.reliabilityScore}>Reliability score</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.supplier} className="border-b border-edge hover:bg-bg-elevated motion-safe-only">
                  <td className="p-3 font-display text-base font-semibold uppercase tracking-wide text-primary">{row.supplier}</td>
                  <td className="p-3 text-right">
                    <InfoNumber value={row.onTimePct} unit="%" source={sources.onTimeRate} showInfo={false} className="font-mono text-xs" />
                  </td>
                  <td className="p-3 text-right">
                    <InfoNumber value={row.fillPct} unit="%" source={sources.fillRate} showInfo={false} className="font-mono text-xs" />
                  </td>
                  <td className="p-3 text-right">
                    <InfoNumber value={row.averageDelayDays} unit="days" source={sources.averageDelayDays} showInfo={false} className="font-mono text-xs" />
                  </td>
                  <td className="p-3 text-right">
                    <InfoNumber value={row.delayStdDev} unit="days" source={sources.delayStdDev} showInfo={false} className="font-mono text-xs" />
                  </td>
                  <td className="p-3 text-right">
                    <InfoNumber value={row.orderCount} unit="orders" source="Number of cleaned purchase orders for this supplier." showInfo={false} className="font-mono text-xs" />
                  </td>
                  <td className="p-3 text-center">
                    <RadialGauge value={row.reliabilityScore} label={`${row.supplier} reliability`} source={sources.reliabilityScore} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
