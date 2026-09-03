import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, UserPlus, Users } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import { useAsync } from '../lib/hooks'
import { age, formatDate, relativeTime, yearsSince } from '../lib/format'
import { patientsApi, scansApi } from '../api/client'
import SeverityBadge from '../components/ui/SeverityBadge'
import type { QueueItem } from '../types'

export default function Patients() {
  const [q, setQ] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const { data, loading, error } = useAsync(() => patientsApi.list({ q }), [q])
  const queue = useAsync(() => scansApi.queue(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // latest pending scan per patient, for a quick status column
  const pendingByPatient = new Map<string, QueueItem>()
  queue.data?.forEach((item) => {
    if (!pendingByPatient.has(item.patient.id)) pendingByPatient.set(item.patient.id, item)
  })

  return (
    <AppShell
      title="Patients"
      actions={
        <button type="button" className="btn-primary" onClick={() => alert('New patient form — not wired in this prototype.')}>
          <UserPlus className="h-4 w-4" /> New patient
        </button>
      }
    >
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or MRN…"
          className="field pl-9"
          aria-label="Search patients"
        />
        <kbd className="kbd absolute right-3 top-1/2 -translate-y-1/2">/</kbd>
      </div>

      {error && <ErrorNote message={error} />}
      {loading && <Spinner label="Loading patients…" />}

      {data && (
        <p className="mt-4 text-xs text-muted">
          {data.total} patient{data.total === 1 ? '' : 's'}
          {q && <> matching “{q}”</>}
        </p>
      )}

      {data && data.data.length === 0 && (
        <div className="panel mt-2">
          <EmptyState icon={<Users className="h-8 w-8" />} title="No patients found" hint="Try a different name or MRN." />
        </div>
      )}

      {data && data.data.length > 0 && (
        <div className="panel mt-2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-3 py-2.5 font-medium">MRN</th>
                  <th className="px-3 py-2.5 font-medium">Age / Sex</th>
                  <th className="px-3 py-2.5 font-medium">Diabetic since</th>
                  <th className="px-3 py-2.5 font-medium">Latest scan</th>
                  <th className="px-4 py-2.5 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.map((p) => {
                  const pending = pendingByPatient.get(p.id)
                  return (
                    <tr key={p.id} className="cursor-pointer hover:bg-surface-2">
                      <td className="px-4 py-2.5">
                        <Link to={`/patients/${p.id}`} className="font-medium text-fg hover:text-primary">
                          {p.last_name}, {p.first_name}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 mono-id">{p.mrn}</td>
                      <td className="px-3 py-2.5 text-muted">
                        {age(p.date_of_birth)} · {p.sex}
                      </td>
                      <td className="px-3 py-2.5 text-muted">
                        {formatDate(p.diabetic_since)}{' '}
                        <span className="text-xs">({yearsSince(p.diabetic_since)}y)</span>
                      </td>
                      <td className="px-3 py-2.5">
                        {pending ? (
                          <span className="flex items-center gap-2">
                            <SeverityBadge score={pending.scan.priority_severity} size="sm" />
                            <span className="text-xs text-muted">{relativeTime(pending.scan.upload_timestamp)}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link to={`/patients/${p.id}`} className="text-xs font-medium text-primary hover:underline">
                          Open
                        </Link>
                      </td>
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
