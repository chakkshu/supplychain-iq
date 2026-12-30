import { useApp } from '../../store/AppContext.jsx';
import InfoNumber from '../ui/InfoNumber.jsx';
import StatusLED from '../ui/StatusLED.jsx';

export default function StatusBar() {
  const { statusMessage, cleaningReport, meta, busy } = useApp();
  const syncedAt = cleaningReport?.generatedAt
    ? new Date(cleaningReport.generatedAt).toLocaleTimeString('en-GB', { hour12: false })
    : '—';

  return (
    <footer className="mb-14 flex flex-wrap items-center justify-between gap-3 border-t border-edge bg-bg-surface px-4 py-2 font-mono text-xs text-text-secondary md:mb-0 md:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <StatusLED state={busy ? 'warning' : 'ok'} label={busy ? 'Processing' : 'Feed healthy'} />
        <span>{statusMessage}</span>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <InfoNumber
          value={meta.historyDays}
          unit="days history"
          source="Number of distinct calendar days in the cleaned active dataset."
          showInfo={false}
          className="font-mono text-xs text-text-secondary"
        />
        <span>Last sync: <span className="text-text-primary">{syncedAt}</span></span>
      </div>
    </footer>
  );
}
