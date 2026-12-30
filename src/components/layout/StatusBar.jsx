import StatusLED from '../ui/StatusLED.jsx';

export default function StatusBar({
  freshness = '2 min ago',
  modelVersion = 'v2.4.1',
  syncTime = '14:02 UTC',
}) {
  return (
    <footer className="mb-14 flex flex-wrap items-center justify-between gap-3 border-t border-edge bg-bg-surface px-4 py-2 font-mono text-xs text-text-secondary md:mb-0 md:px-6">
      <div className="flex items-center gap-4">
        <StatusLED state="ok" label="Feed healthy" />
        <span>Data freshness: <span className="text-text-primary">{freshness}</span></span>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span>Model: <span className="text-text-primary">{modelVersion}</span></span>
        <span>Last sync: <span className="text-text-primary">{syncTime}</span></span>
      </div>
    </footer>
  );
}
