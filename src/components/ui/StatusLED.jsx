import { motion, useReducedMotion } from 'framer-motion';

const LED_STYLE = {
  ok: { dot: 'bg-status-ok', glow: 'shadow-glow-ok', text: 'text-status-okText' },
  warning: { dot: 'bg-status-warning', glow: 'shadow-glow-warning', text: 'text-status-warningText' },
  critical: { dot: 'bg-status-critical', glow: 'shadow-glow-critical', text: 'text-status-criticalText' },
  offline: { dot: 'bg-text-muted', glow: 'shadow-glow-offline', text: 'text-text-muted' },
};

export default function StatusLED({ state = 'ok', label }) {
  const reducedMotion = useReducedMotion();
  const style = LED_STYLE[state] ?? LED_STYLE.offline;
  const shouldPulse = state === 'critical' && !reducedMotion;

  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
      <motion.span
        aria-hidden="true"
        className={`inline-block h-2.5 w-2.5 rounded-full ${style.dot} ${style.glow}`}
        animate={shouldPulse ? { opacity: [1, 0.3, 1], scale: [1, 1.25, 1] } : { opacity: 1, scale: 1 }}
        transition={shouldPulse ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
      />
      <span className={style.text}>{label ?? state}</span>
    </span>
  );
}
