import type { SeverityScore } from '../../types'
import { SEVERITY_HEX, SEVERITY_LABEL, SEVERITY_SHORT } from '../../types'

interface Props {
  score: SeverityScore | null
  /** 'short' → "Mild" · 'long' → "Mild NPDR" */
  variant?: 'short' | 'long'
  size?: 'sm' | 'md'
  className?: string
}

/** Pill-shaped DR status indicator (DESIGN_SYSTEM.md → Severity Badges). */
export default function SeverityBadge({ score, variant = 'short', size = 'md', className = '' }: Props) {
  if (score === null || score === undefined) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-muted" />
        Pending
      </span>
    )
  }
  const hex = SEVERITY_HEX[score]
  const label = variant === 'long' ? SEVERITY_LABEL[score] : SEVERITY_SHORT[score]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 font-medium ${
        size === 'sm' ? 'py-0 text-[11px]' : 'py-0.5 text-xs'
      } ${className}`}
      style={{ color: hex, borderColor: `${hex}55`, background: `${hex}12` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: hex }} />
      {label}
    </span>
  )
}
