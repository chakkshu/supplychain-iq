import { formatDays, formatQuantity } from '../lib/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function AlertFeed({ alerts = [], emptyMessage = 'No active stock alerts.' }) {
  if (alerts.length === 0) {
    return <p className="py-4 font-mono text-sm text-text-muted">{emptyMessage}</p>;
  }

  return (
    <ul className="divide-y divide-edge">
      {alerts.map((alert) => (
        <li key={`${alert.branchCode}-${alert.skuCode}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={alert.status} />
              <span className="font-mono text-xs text-text-muted">{alert.branchCode}</span>
              <span className="font-medium text-text-primary">{alert.skuName}</span>
              <span className="font-mono text-xs text-text-muted">{alert.skuCode}</span>
            </div>
            <p className="mt-1 font-mono text-xs text-text-secondary">
              {formatQuantity(alert.onHand, alert.unit)} on hand / {formatQuantity(alert.avgDailyDemand, `${alert.unit}/day`)} demand
              {alert.projectedStockoutDay !== null && ` / stockout in ${formatDays(alert.projectedStockoutDay)}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
