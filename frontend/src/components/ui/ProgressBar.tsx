interface ProgressBarProps {
  label: string;
  value: number;
  max?: number;
  tone?: 'primary' | 'success' | 'warning';
  valueLabel?: string;
}

export function ProgressBar({
  label,
  value,
  max = 100,
  tone = 'primary',
  valueLabel,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.max(0, Math.min(value, safeMax));
  const percentage = Math.round((clampedValue / safeMax) * 100);

  return (
    <div className="cr-progress">
      <div className="cr-progress__meta">
        <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{label}</span>
        <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>
          {valueLabel ?? `${percentage}%`}
        </span>
      </div>
      <div
        className="cr-progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={safeMax}
      >
        <div
          className={`cr-progress__fill cr-progress__fill--${tone}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
