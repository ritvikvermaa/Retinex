import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpDown, ArrowUp, ArrowDown, Inbox } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import { useAsync } from '../lib/hooks'
import { age, EYE_SHORT, pct, relativeTime } from '../lib/format'
import { scansApi } from '../api/client'
import type { QueueItem, ScanStatus, SeverityScore } from '../types'
import { SEVERITY_HEX, SEVERITY_SHORT } from '../types'

type SortKey = 'severity' | 'confidence' | 'age' | 'name'
type Dir = 'asc' | 'desc'

const STATUS_LABEL: Record<ScanStatus, string> = {
  PENDING: 'Queued',
  ANALYZING: 'Analyzing',
  REVIEWED: 'Ready for review',
}

export default function Queue() {
  const { data, loading, error } = useAsync(() => scansApi.queue(), [])
  const [sort, setSort] = useState<SortKey>('severity')
  const [dir, setDir] = useState<Dir>('desc')
  const [statusFilter, setStatusFilter] = useState<ScanStatus | 'ALL'>('ALL')

  const rows = useMemo(() => {
    if (!data) return []
    const conf = (q: QueueItem) => {
      const eyes = q.result ? Object.values(q.result.eyes) : []
      return eyes.length ? Math.max(...eyes.map((e) => e!.confidence)) : 0
    }
    const filtered = data.filter((q) => statusFilter === 'ALL' || q.scan.status === statusFilter)
    const sorted = [...filtered].sort((a, b) => {
      let d = 0
      if (sort === 'severity') d = (a.scan.priority_severity ?? -1) - (b.scan.priority_severity ?? -1)
      else if (sort === 'confidence') d = conf(a) - conf(b)
      else if (sort === 'age') d = +new Date(a.scan.upload_timestamp) - +new Date(b.scan.upload_timestamp)
      else d = `${a.patient.last_name}`.localeCompare(`${b.patient.last_name}`)
      return dir === 'asc' ? d : -d
    })
    return sorted
  }, [data, sort, dir, statusFilter])

  const toggleSort = (key: SortKey) => {
    if (sort === key) setDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(key)
      setDir(key === 'name' ? 'asc' : 'desc')
    }
  }

  const SortIcon = ({ k }: { k: SortKey }) =>
    sort !== k ? (
      <ArrowUpDown className="h-3 w-3 opacity-40" />
    ) : dir === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    )

  return (
    <AppShell
      title="Review Queue"
      actions={
        <div className="flex rounded-sm border border-border bg-surface p-0.5 text-xs">
          {(['ALL', 'REVIEWED', 'ANALYZING', 'PENDING'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-[4px] px-2 py-1 font-medium transition-colors ${
                statusFilter === s ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {s === 'ALL' ? 'All' : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      }
    >
      {error && <ErrorNote message={error} />}
      {loading && <Spinner label="Loading review queue…" />}

      {data && rows.length === 0 && (
        <div className="panel">
          <EmptyState icon={<Inbox className="h-8 w-8" />} title="Queue is clear" hint="No scans match this filter." />
        </div>
      )}

      {rows.length > 0 && (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                  <th className="px-4 py-2.5 font-medium">
                    <button className="inline-flex items-center gap-1" onClick={() => toggleSort('name')}>
                      Patient <SortIcon k="name" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Eyes</th>
                  <th className="px-3 py-2.5 font-medium">
                    <button className="inline-flex items-center gap-1" onClick={() => toggleSort('severity')}>
                      AI severity <SortIcon k="severity" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <button className="inline-flex items-center gap-1" onClick={() => toggleSort('confidence')}>
                      Confidence <SortIcon k="confidence" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">
                    <button className="inline-flex items-center gap-1" onClick={() => toggleSort('age')}>
                      Uploaded <SortIcon k="age" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ scan, patient, result }) => {
                  const eyes = result ? (Object.values(result.eyes)) : []
                  const maxConf = eyes.length ? Math.max(...eyes.map((e) => e!.confidence)) : null
                  return (
                    <tr key={scan.id} className="group cursor-pointer hover:bg-surface-2">
                      <td className="px-4 py-2.5">
                        <Link to={`/scans/${scan.id}`} className="block">
                          <span className="font-medium text-fg">
                            {patient.last_name}, {patient.first_name}
                          </span>
                          <span className="ml-2 mono-id">{patient.mrn}</span>
                          <span className="ml-2 text-xs text-muted">· {age(patient.date_of_birth)}y</span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono text-xs text-muted">
                          {scan.eyes.map((e) => EYE_SHORT[e]).join(' / ')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {result
                            ? scan.eyes.map((e) => (
                                <span key={e} className="inline-flex items-center gap-1">
                                  <span className="font-mono text-[10px] text-muted">{EYE_SHORT[e]}</span>
                                  <SevChip severity={result.eyes[e]?.severity ?? null} />
                                </span>
                              ))
                            : <SeverityBadge score={null} />}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-fg">{maxConf != null ? pct(maxConf) : '—'}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs ${
                            scan.status === 'REVIEWED' ? 'text-success' : 'text-muted'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              scan.status === 'REVIEWED'
                                ? 'bg-success'
                                : scan.status === 'ANALYZING'
                                  ? 'animate-pulse bg-warning'
                                  : 'bg-muted'
                            }`}
                          />
                          {STATUS_LABEL[scan.status]}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">{relativeTime(scan.upload_timestamp)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  )
}

function SevChip({ severity }: { severity: SeverityScore | null }) {
  if (severity === null) return <span className="text-xs text-muted">—</span>
  return (
    <span
      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
      style={{ color: SEVERITY_HEX[severity], background: `${SEVERITY_HEX[severity]}18` }}
    >
      {SEVERITY_SHORT[severity]}
    </span>
  )
}
