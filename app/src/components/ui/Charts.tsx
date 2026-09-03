import type { DashboardStats, SeverityScore } from '../../types'
import { SEVERITY_HEX, SEVERITY_SHORT } from '../../types'

/** Weekly scan volume — grouped bars (total vs high-risk). Pure SVG, no deps. */
export function WeeklyVolumeChart({ data }: { data: DashboardStats['weekly_volume'] }) {
  const max = Math.max(...data.map((d) => d.scans), 1)
  const W = 520
  const H = 150
  const pad = { l: 4, r: 4, t: 8, b: 20 }
  const bw = (W - pad.l - pad.r) / data.length

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[150px] w-full" role="img" aria-label="Weekly scan volume, last 8 weeks">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line
          key={f}
          x1={pad.l}
          x2={W - pad.r}
          y1={pad.t + (H - pad.t - pad.b) * (1 - f)}
          y2={pad.t + (H - pad.t - pad.b) * (1 - f)}
          stroke="rgb(226 232 240)"
          strokeWidth={1}
        />
      ))}
      {data.map((d, i) => {
        const x = pad.l + i * bw
        const h = (d.scans / max) * (H - pad.t - pad.b)
        const hr = (d.high_risk / max) * (H - pad.t - pad.b)
        return (
          <g key={d.week}>
            <rect x={x + bw * 0.18} y={H - pad.b - h} width={bw * 0.64} height={h} rx={2} fill="rgb(15 61 110 / 0.18)" />
            <rect x={x + bw * 0.18} y={H - pad.b - hr} width={bw * 0.64} height={hr} rx={2} fill="#C92A2A" />
            <text x={x + bw / 2} y={H - 6} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              {d.week}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Severity distribution — horizontal stacked bar + legend. */
export function SeverityDistribution({ dist }: { dist: Record<SeverityScore, number> }) {
  const total = Object.values(dist).reduce((a, b) => a + b, 0) || 1
  const scores = [0, 1, 2, 3, 4] as SeverityScore[]
  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full">
        {scores.map((s) => (
          <div
            key={s}
            style={{ width: `${(dist[s] / total) * 100}%`, background: SEVERITY_HEX[s] }}
            title={`${SEVERITY_SHORT[s]}: ${dist[s]}`}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
        {scores.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEVERITY_HEX[s] }} />
            <span className="text-muted">{SEVERITY_SHORT[s]}</span>
            <span className="ml-auto font-mono font-medium text-fg">{dist[s]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Tiny sparkline for patient severity trend over visits. */
export function Sparkline({ values, width = 120, height = 32 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null
  const max = 4
  const step = width / (values.length - 1)
  const pts = values.map((v, i) => `${i * step},${height - (v / max) * (height - 4) - 2}`)
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="overflow-visible" aria-hidden>
      <polyline points={pts.join(' ')} fill="none" stroke="rgb(15 61 110)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      {values.map((v, i) => (
        <circle key={i} cx={i * step} cy={height - (v / max) * (height - 4) - 2} r={2} fill={SEVERITY_HEX[v as SeverityScore] ?? '#0F3D6E'} />
      ))}
    </svg>
  )
}
