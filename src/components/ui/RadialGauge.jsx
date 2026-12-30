const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const CENTER = 100;

function polarToCartesian(radius, angleDeg) {
  const radians = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(radians),
    y: CENTER + radius * Math.sin(radians),
  };
}

function describeArc(radius, startDeg, endDeg) {
  const start = polarToCartesian(radius, startDeg);
  const end = polarToCartesian(radius, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function angleForPercent(percent) {
  return START_ANGLE + (percent / 100) * SWEEP_ANGLE;
}

const ZONES = [
  { from: 0, to: 40, strokeClass: 'stroke-status-critical' },
  { from: 40, to: 75, strokeClass: 'stroke-status-warning' },
  { from: 75, to: 100, strokeClass: 'stroke-status-ok' },
];

export default function RadialGauge({ value = 0, label = 'Index' }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const valueAngle = angleForPercent(clamped);
  const activeZone = ZONES.find((zone) => clamped >= zone.from && clamped <= zone.to) ?? ZONES[0];

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 200" className="h-48 w-48" role="img" aria-label={`${label}: ${Math.round(clamped)}%`}>
        {ZONES.map((zone) => (
          <path
            key={zone.from}
            d={describeArc(76, angleForPercent(zone.from) + 1, angleForPercent(zone.to) - 1)}
            className={zone.strokeClass}
            fill="none"
            strokeWidth="8"
            strokeOpacity="0.35"
          />
        ))}

        {Array.from({ length: 11 }, (_, index) => {
          const angle = START_ANGLE + (index / 10) * SWEEP_ANGLE;
          const major = index === 0 || index === 5 || index === 10;
          const inner = polarToCartesian(major ? 58 : 63, angle);
          const outer = polarToCartesian(68, angle);
          return (
            <line
              key={index}
              x1={inner.x.toFixed(2)}
              y1={inner.y.toFixed(2)}
              x2={outer.x.toFixed(2)}
              y2={outer.y.toFixed(2)}
              className={major ? 'stroke-accent' : 'stroke-edge'}
              strokeWidth={major ? 2 : 1}
            />
          );
        })}

        {clamped > 0 && (
          <path
            d={describeArc(76, START_ANGLE, Math.max(START_ANGLE + 1, valueAngle))}
            className={activeZone.strokeClass}
            fill="none"
            strokeWidth="10"
          />
        )}

        <text
          x={CENTER}
          y={CENTER + 4}
          textAnchor="middle"
          className="fill-text-primary font-mono text-3xl font-bold"
        >
          {Math.round(clamped)}%
        </text>
        <text
          x={CENTER}
          y={CENTER + 26}
          textAnchor="middle"
          className="fill-text-secondary font-display text-sm font-semibold uppercase tracking-widest"
        >
          {label}
        </text>
      </svg>
    </div>
  );
}
