import { Link } from 'react-router-dom'
import {
  UploadCloud,
  ListChecks,
  ArrowRight,
  AlertTriangle,
  Clock,
  ScanLine,
  ClipboardCheck,
  CircleDot,
} from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import { WeeklyVolumeChart, SeverityDistribution } from '../components/ui/Charts'
import { useAsync } from '../lib/hooks'
import { relativeTime } from '../lib/format'
import { dashboardApi, scansApi } from '../api/client'
import { currentUser } from '../data/mockDb'
import type { ActivityEvent } from '../types'

const ACTIVITY_ICON: Record<ActivityEvent['kind'], typeof CircleDot> = {
  upload: UploadCloud,
  analyzed: ScanLine,
  finalized: ClipboardCheck,
  flagged: AlertTriangle,
}

export default function Dashboard() {
  const stats = useAsync(() => dashboardApi.stats(), [])
  const feed = useAsync(() => dashboardApi.activity(), [])
  const queue = useAsync(() => scansApi.queue(), [])

  return (
    <AppShell
      title="Dashboard"
      actions={
        <>
          <Link to="/upload" className="btn-ghost hidden sm:inline-flex">
            <UploadCloud className="h-4 w-4" /> Upload scan
          </Link>
          <Link to="/queue" className="btn-primary">
            <ListChecks className="h-4 w-4" /> Review queue
          </Link>
        </>
      }
    >
      <p className="text-sm text-muted">
        Welcome back, <span className="font-medium text-fg">{currentUser.name.replace('Dr. ', 'Dr. ')}</span>. Here's the clinic at a glance.
      </p>

      {stats.error && <ErrorNote message={stats.error} />}
      {stats.loading && <Spinner label="Loading clinic stats…" />}

      {stats.data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Pending reviews" value={stats.data.pending_reviews} icon={ListChecks} to="/queue" tone="warning" />
            <StatCard label="Scans today" value={stats.data.scans_today} icon={ScanLine} />
            <StatCard label="High-risk cases" value={stats.data.high_risk} icon={AlertTriangle} to="/queue" tone="danger" />
            <StatCard label="Avg turnaround" value={`${stats.data.avg_turnaround_min}m`} icon={Clock} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <section className="panel p-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Weekly volume</h2>
                <span className="text-xs text-muted">total vs high-risk · 8 weeks</span>
              </div>
              <div className="mt-3">
                <WeeklyVolumeChart data={stats.data.weekly_volume} />
              </div>
            </section>

            <section className="panel p-4">
              <h2 className="text-sm font-semibold">Severity mix</h2>
              <p className="text-xs text-muted">reviewed scans, this week</p>
              <div className="mt-4">
                <SeverityDistribution dist={stats.data.severity_distribution} />
              </div>
            </section>
          </div>
        </>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* priority queue preview */}
        <section className="panel overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Top of the review queue</h2>
            <Link to="/queue" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              Open queue <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {queue.loading && <Spinner label="Loading queue…" />}
          {queue.data && (
            <ul className="divide-y divide-border">
              {queue.data.slice(0, 5).map(({ scan, patient }) => (
                <li key={scan.id}>
                  <Link to={`/scans/${scan.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
                    <SeverityBadge score={scan.priority_severity} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {patient.last_name}, {patient.first_name[0]}.
                    </span>
                    <span className="mono-id hidden sm:inline">{patient.mrn}</span>
                    <span className="text-xs text-muted">{relativeTime(scan.upload_timestamp)}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* activity feed */}
        <section className="panel overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Recent activity</h2>
          </div>
          {feed.loading && <Spinner label="Loading…" />}
          {feed.data && (
            <ul className="divide-y divide-border">
              {feed.data.map((ev) => {
                const Icon = ACTIVITY_ICON[ev.kind]
                const row = (
                  <div className="flex gap-3 px-4 py-3">
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${ev.kind === 'flagged' ? 'text-danger' : 'text-muted'}`}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-snug text-fg">{ev.text}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{relativeTime(ev.at)}</p>
                    </div>
                  </div>
                )
                return (
                  <li key={ev.id}>
                    {ev.scan_id ? (
                      <Link to={`/scans/${ev.scan_id}`} className="block hover:bg-surface-2">
                        {row}
                      </Link>
                    ) : (
                      row
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  to,
  tone = 'default',
}: {
  label: string
  value: string | number
  icon: typeof CircleDot
  to?: string
  tone?: 'default' | 'warning' | 'danger'
}) {
  const toneClass =
    tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-primary'
  const body = (
    <div className="panel h-full p-4 transition-colors hover:bg-surface-2">
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        <Icon className={`h-4 w-4 ${toneClass}`} />
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold text-fg">{value}</p>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}
