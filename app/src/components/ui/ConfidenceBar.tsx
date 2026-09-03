import { pct } from '../../lib/format'

interface Props {
  value: number // 0–1
  label?: string
  className?: string
}

/** Horizontal model-confidence meter. Color-neutral (navy) — confidence is
 *  not a risk signal, so it must not read as one. */
export default function ConfidenceBar({ value, label = 'Confidence', className = '' }: Props) {
  const clamped = Math.max(0, Math.min(1, value))
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between">
        <span className="stat-label">{label}</span>
        <span className="font-mono text-sm font-medium text-fg">{pct(clamped)}</span>
      </div>
      <div
        className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuenow={Math.round(clamped * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${clamped * 100}%` }} />
      </div>
    </div>
  )
}
