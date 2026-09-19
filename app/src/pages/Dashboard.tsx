import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UploadCloud,
  ListChecks,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  AlertTriangle,
  ScanLine,
  CircleDot,
  Loader2,
  Inbox,
  UserPlus,
  X,
} from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import { WeeklyVolumeChart, SeverityDistribution } from '../components/ui/Charts'
import { useAsync } from '../lib/hooks'
import { age, fullName, pct, relativeTime } from '../lib/format'
import { dashboardApi, patientsApi, scansApi } from '../api/client'
import { currentUser, patients } from '../data/mockDb'
import type { QueueItem, SeverityScore } from '../types'
import { SEVERITY_SHORT } from '../types'

type StatusFilter = 'ALL' | 'SCREENED' | 'NOT_SCREENED'
type AgeFilter = 'ALL' | 'UNDER_60' | '60_69' | '70_PLUS'
type SeverityFilter = 'ALL' | SeverityScore
type SortKey = 'severity' | 'confidence' | 'uploaded' | 'name'
type Dir = 'asc' | 'desc'

export default function Dashboard() {
  const stats = useAsync(() => dashboardApi.stats(), [])

  return (
    <AppShell>
      <p className="text-sm text-muted">
        Welcome back, <span className="font-medium text-fg">{currentUser.name}</span>. Here's the clinic at a glance.
      </p>

      <div className="mt-4">
        <UploadScanCard />
      </div>

      {stats.error && <ErrorNote message={stats.error} />}
      {stats.loading && <Spinner label="Loading clinic stats…" />}

      {stats.data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard label="Pending reviews" value={stats.data.pending_reviews} icon={ListChecks} tone="warning" />
            <StatCard label="Scans today" value={stats.data.scans_today} icon={ScanLine} />
            <StatCard label="High-risk cases" value={stats.data.high_risk} icon={AlertTriangle} tone="danger" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <section className="panel p-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Weekly volume</h2>
                <span className="text-xs text-muted">Total vs High-Risk · 8 weeks</span>
              </div>
              <div className="mt-3">
                <WeeklyVolumeChart data={stats.data.weekly_volume} />
              </div>
            </section>

            <section className="panel p-4">
              <h2 className="text-sm font-semibold">Severity mix</h2>
              <p className="text-xs text-muted">Reviewed scans, This week</p>
              <div className="mt-4">
                <SeverityDistribution dist={stats.data.severity_distribution} />
              </div>
            </section>
          </div>
        </>
      )}

      <div className="mt-4">
        <ReviewQueue />
      </div>
    </AppShell>
  )
}

function ReviewQueue() {
  const { data, loading, error, reload } = useAsync(() => scansApi.queue(), [])
  const [sort, setSort] = useState<SortKey>('severity')
  const [dir, setDir] = useState<Dir>('desc')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('ALL')
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('ALL')
  const [showAddPatient, setShowAddPatient] = useState(false)

  const rows = useMemo(() => {
    if (!data) return []
    const conf = (q: QueueItem) => {
      const eyes = q.result ? Object.values(q.result.eyes) : []
      return eyes.length ? Math.max(...eyes.map((e) => e!.confidence)) : 0
    }
    const filtered = data.filter((q) => {
      const screened = q.note !== null
      if (statusFilter === 'SCREENED' && !screened) return false
      if (statusFilter === 'NOT_SCREENED' && screened) return false

      if (ageFilter !== 'ALL') {
        const patientAge = age(q.patient.date_of_birth)
        if (ageFilter === 'UNDER_60' && patientAge >= 60) return false
        if (ageFilter === '60_69' && (patientAge < 60 || patientAge >= 70)) return false
        if (ageFilter === '70_PLUS' && patientAge < 70) return false
      }

      if (severityFilter !== 'ALL' && q.scan?.priority_severity !== severityFilter) return false

      return true
    })
    const sorted = [...filtered].sort((a, b) => {
      let d = 0
      if (sort === 'severity') d = (a.scan?.priority_severity ?? -1) - (b.scan?.priority_severity ?? -1)
      else if (sort === 'confidence') d = conf(a) - conf(b)
      else if (sort === 'uploaded') {
        const timeA = a.scan ? +new Date(a.scan.upload_timestamp) : 0
        const timeB = b.scan ? +new Date(b.scan.upload_timestamp) : 0
        d = timeA - timeB
      } else d = fullName(a.patient).localeCompare(fullName(b.patient))
      return dir === 'asc' ? d : -d
    })
    return sorted
  }, [data, sort, dir, statusFilter, ageFilter, severityFilter])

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
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Review Queue</h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="field w-auto py-1.5 text-xs"
            aria-label="Filter by status"
          >
            <option value="ALL">All statuses</option>
            <option value="SCREENED">Screened</option>
            <option value="NOT_SCREENED">Not screened</option>
          </select>
          <select
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value as AgeFilter)}
            className="field w-auto py-1.5 text-xs"
            aria-label="Filter by age"
          >
            <option value="ALL">All ages</option>
            <option value="UNDER_60">Under 60</option>
            <option value="60_69">60–69</option>
            <option value="70_PLUS">70+</option>
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value === 'ALL' ? 'ALL' : (Number(e.target.value) as SeverityScore))}
            className="field w-auto py-1.5 text-xs"
            aria-label="Filter by severity"
          >
            <option value="ALL">All severities</option>
            {([0, 1, 2, 3, 4] as SeverityScore[]).map((s) => (
              <option key={s} value={s}>
                {SEVERITY_SHORT[s]}
              </option>
            ))}
          </select>
          <button type="button" className="btn-primary" onClick={() => setShowAddPatient(true)}>
            <UserPlus className="h-4 w-4" /> Add patient
          </button>
        </div>
      </div>

      {error && <ErrorNote message={error} />}
      {loading && <Spinner label="Loading patients…" />}

      {data && rows.length === 0 && (
        <EmptyState icon={<Inbox className="h-8 w-8" />} title="No patients" hint="No patients match this filter." />
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">
                  <button className="inline-flex items-center gap-1" onClick={() => toggleSort('name')}>
                    Patient <SortIcon k="name" />
                  </button>
                </th>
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
                  <button className="inline-flex items-center gap-1" onClick={() => toggleSort('uploaded')}>
                    Uploaded <SortIcon k="uploaded" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ scan, patient, result, note }) => {
                const eyes = result ? Object.values(result.eyes) : []
                const maxConf = eyes.length ? Math.max(...eyes.map((e) => e!.confidence)) : null
                const screened = note !== null
                const nameCell = (
                  <>
                    <span className="font-medium text-fg">{fullName(patient)}</span>
                    <span className="ml-2 mono-id">{patient.mrn}</span>
                    <span className="ml-2 text-xs text-muted">· {age(patient.date_of_birth)}y</span>
                  </>
                )
                return (
                  <tr key={patient.id} className={scan ? 'group cursor-pointer hover:bg-surface-2' : ''}>
                    <td className="px-4 py-2.5">
                      {scan ? (
                        <Link to={`/scans/${scan.id}`} className="block">
                          {nameCell}
                        </Link>
                      ) : (
                        <div>{nameCell}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <SeverityBadge score={scan?.priority_severity ?? null} />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-fg">{maxConf != null ? pct(maxConf) : '—'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs ${screened ? 'text-success' : 'text-muted'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${screened ? 'bg-success' : 'bg-border'}`} />
                        {screened ? 'Screened' : 'Not screened'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted">{scan ? relativeTime(scan.upload_timestamp) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAddPatient && (
        <AddPatientModal
          onClose={() => setShowAddPatient(false)}
          onAdded={() => {
            setShowAddPatient(false)
            reload()
          }}
        />
      )}
    </section>
  )
}

function AddPatientModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [sex, setSex] = useState<'M' | 'F'>('F')
  const [dob, setDob] = useState('')
  const [diabeticSince, setDiabeticSince] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!firstName.trim() || !lastName.trim() || !dob) {
      setError('Full name and date of birth are required.')
      return
    }
    setSubmitting(true)
    try {
      await patientsApi.create({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        sex,
        date_of_birth: dob,
        diabetic_since: diabeticSince || dob,
        phone: phone.trim() || undefined,
      })
      onAdded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fg/40 p-4" onClick={onClose}>
      <div
        className="panel w-full max-w-md p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Add patient"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-fg">Add patient</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          {error && (
            <p className="rounded-sm border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className="mb-1 block text-xs font-medium text-muted">First name</label>
              <input id="firstName" className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1 block text-xs font-medium text-muted">Last name</label>
              <input id="lastName" className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dob" className="mb-1 block text-xs font-medium text-muted">Date of birth</label>
              <input id="dob" type="date" className="field" value={dob} onChange={(e) => setDob(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="sex" className="mb-1 block text-xs font-medium text-muted">Sex</label>
              <select id="sex" className="field" value={sex} onChange={(e) => setSex(e.target.value as 'M' | 'F')}>
                <option value="F">Female</option>
                <option value="M">Male</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="diabeticSince" className="mb-1 block text-xs font-medium text-muted">Diabetic since</label>
              <input
                id="diabeticSince"
                type="date"
                className="field"
                value={diabeticSince}
                onChange={(e) => setDiabeticSince(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="phone" className="mb-1 block text-xs font-medium text-muted">Phone</label>
              <input id="phone" type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Adding…' : 'Add patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png']

function UploadScanCard() {
  const navigate = useNavigate()
  const [patientId, setPatientId] = useState('')
  const [rightEyeFile, setRightEyeFile] = useState<File | null>(null)
  const [leftEyeFile, setLeftEyeFile] = useState<File | null>(null)
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'analyzing' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  function pickFile(file: File | undefined, setFile: (f: File | null) => void) {
    if (!file) {
      setFile(null)
      return
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Only JPEG or PNG images are accepted.')
      setFile(null)
      return
    }
    setError(null)
    setFile(file)
  }

  const ready = !!patientId && !!rightEyeFile && !!leftEyeFile

  async function handleUpload() {
    if (!ready) return
    setError(null)
    try {
      setPhase('uploading')
      const { scan_id } = await scansApi.upload({ patient_id: patientId, eyes: ['OD', 'OS'] })
      setPhase('analyzing')
      await scansApi.analyze(scan_id)
      navigate(`/scans/${scan_id}`)
    } catch {
      setPhase('error')
      setError('Something went wrong. Please try again.')
    }
  }

  const loading = phase === 'uploading' || phase === 'analyzing'

  return (
    <section className="panel p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <UploadCloud className="h-4 w-4 text-primary" /> Upload scan
      </h2>

      {loading ? (
        <div className="flex min-h-[140px] flex-col items-center justify-center gap-3 py-6 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm font-medium text-fg">
            {phase === 'uploading' ? 'Uploading images…' : 'Running AI analysis…'}
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {error && (
            <p className="rounded-sm border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">{error}</p>
          )}
          <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <div>
              <label htmlFor="upload-patient" className="mb-1 block text-xs font-medium text-muted">Patient</label>
              <select id="upload-patient" value={patientId} onChange={(e) => setPatientId(e.target.value)} className="field">
                <option value="">Select a patient…</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)} — {p.mrn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-od" className="mb-1 block text-xs font-medium text-muted">Right eye (OD) image</label>
              <input
                id="upload-od"
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => pickFile(e.target.files?.[0], setRightEyeFile)}
                className="field file:mr-2 file:rounded-sm file:border-0 file:bg-surface-2 file:px-2 file:py-1 file:text-xs file:font-medium"
              />
            </div>

            <div>
              <label htmlFor="upload-os" className="mb-1 block text-xs font-medium text-muted">Left eye (OS) image</label>
              <input
                id="upload-os"
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => pickFile(e.target.files?.[0], setLeftEyeFile)}
                className="field file:mr-2 file:rounded-sm file:border-0 file:bg-surface-2 file:px-2 file:py-1 file:text-xs file:font-medium"
              />
            </div>
          </div>

          <button type="button" className="btn-primary" disabled={!ready} onClick={handleUpload}>
            Upload & analyze
          </button>
        </div>
      )}
    </section>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: string | number
  icon: typeof CircleDot
  tone?: 'default' | 'warning' | 'danger'
}) {
  const toneClass = tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-primary'
  return (
    <div className="panel h-full p-4">
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        <Icon className={`h-4 w-4 ${toneClass}`} />
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold text-fg">{value}</p>
    </div>
  )
}
