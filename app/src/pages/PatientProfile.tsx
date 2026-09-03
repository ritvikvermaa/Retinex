import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileText, CalendarClock } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import { Sparkline } from '../components/ui/Charts'
import { useAsync } from '../lib/hooks'
import { age, EYE_SHORT, formatDate, formatDateTime, yearsSince } from '../lib/format'
import { downloadCSV } from '../lib/report'
import { patientsApi } from '../api/client'
import { SEVERITY_LABEL, type Eye, type SeverityScore } from '../types'

export default function PatientProfile() {
  const { id = '' } = useParams()
  const { data, loading, error } = useAsync(() => patientsApi.get(id), [id])

  const lead = (
    <Link to="/patients" className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Back to patients">
      <ArrowLeft className="h-4 w-4" />
    </Link>
  )

  if (loading) return <AppShell title="Patient" lead={lead}><Spinner /></AppShell>
  if (error) return <AppShell title="Patient" lead={lead}><ErrorNote message={error} /></AppShell>
  if (!data) return (
    <AppShell title="Patient not found" lead={lead}>
      <div className="panel"><EmptyState title="Patient not found" hint="This MRN doesn't exist in the prototype dataset." /></div>
    </AppShell>
  )

  const { patient, history } = data
  const reviewed = [...history].reverse().filter((h) => h.result)
  const trend = reviewed.map((h) => {
    const sevs = Object.values(h.result!.eyes).map((e) => e!.severity)
    return Math.max(0, ...sevs)
  })

  const exportHistory = () => {
    downloadCSV(
      history.map((h) => ({
        scan_id: h.scan.id,
        date: formatDate(h.scan.upload_timestamp),
        status: h.scan.status,
        od_severity: h.result?.eyes.OD ? SEVERITY_LABEL[h.result.eyes.OD.severity] : '',
        os_severity: h.result?.eyes.OS ? SEVERITY_LABEL[h.result.eyes.OS.severity] : '',
        final_diagnosis: h.note?.final_diagnosis ?? '',
        signed_by: h.note?.doctor_name ?? '',
      })),
      `${patient.mrn}-history.csv`,
    )
  }

  return (
    <AppShell
      title={`${patient.last_name}, ${patient.first_name}`}
      lead={lead}
      actions={
        <button type="button" className="btn-ghost" onClick={exportHistory}>
          <Download className="h-4 w-4" /> Export history
        </button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* sticky demographics */}
        <div className="lg:sticky lg:top-0 lg:self-start">
          <section className="panel p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {patient.first_name[0]}
                {patient.last_name[0]}
              </span>
              <div>
                <p className="font-semibold">
                  {patient.last_name}, {patient.first_name}
                </p>
                <p className="mono-id">{patient.mrn}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <Row k="Age / Sex" v={`${age(patient.date_of_birth)} · ${patient.sex === 'M' ? 'Male' : 'Female'}`} />
              <Row k="Date of birth" v={formatDate(patient.date_of_birth)} />
              <Row k="Diabetic since" v={`${formatDate(patient.diabetic_since)} · ${yearsSince(patient.diabetic_since)}y`} />
              <Row k="Phone" v={patient.phone ?? '—'} />
              <Row k="Registered" v={formatDate(patient.created_at)} />
            </dl>
          </section>

          <section className="panel mt-4 p-4">
            <h3 className="text-sm font-semibold">DR severity trend</h3>
            <p className="text-xs text-muted">worst eye per visit</p>
            {trend.length >= 2 ? (
              <div className="mt-3">
                <Sparkline values={trend} width={252} height={44} />
                <div className="mt-1 flex justify-between text-[10px] text-muted">
                  <span>{formatDate(reviewed[0].scan.upload_timestamp)}</span>
                  <span>{formatDate(reviewed[reviewed.length - 1].scan.upload_timestamp)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">Needs ≥2 graded scans.</p>
            )}
          </section>
        </div>

        {/* scan history */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Scan history</h2>
            <span className="text-xs text-muted">{history.length} visit{history.length === 1 ? '' : 's'}</span>
          </div>

          {history.length === 0 && (
            <div className="panel">
              <EmptyState
                icon={<CalendarClock className="h-8 w-8" />}
                title="No scans on record"
                hint="Upload a fundus image to start this patient's history."
                action={
                  <Link to="/upload" className="btn-primary">
                    Upload scan
                  </Link>
                }
              />
            </div>
          )}

          <ol className="space-y-3">
            {history.map((h) => (
              <li key={h.scan.id} className="panel p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-sm font-medium">{formatDateTime(h.scan.upload_timestamp)}</span>
                  <span className="mono-id">{h.scan.id}</span>
                  <span className="text-xs text-muted">· {h.scan.uploaded_by_name}</span>
                  {h.note && (
                    <span
                      className={`ml-auto chip ${h.note.agrees_with_ai ? 'border-success/40 text-success' : 'border-warning/40 text-warning'}`}
                    >
                      {h.note.agrees_with_ai ? 'Agreed with AI' : 'Overrode AI'}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-4">
                  {(['OD', 'OS'] as Eye[])
                    .filter((e) => h.scan.eyes.includes(e))
                    .map((e) => {
                      const r = h.result?.eyes[e]
                      return (
                        <div key={e} className="min-w-[120px]">
                          <p className="stat-label">{EYE_SHORT[e]}</p>
                          {r ? (
                            <div className="mt-1">
                              <SeverityBadge score={r.severity as SeverityScore} variant="long" />
                              <p className="mt-1 font-mono text-[11px] text-muted">{Math.round(r.confidence * 100)}% conf · {r.lesions.length} lesions</p>
                            </div>
                          ) : (
                            <p className="mt-1 text-xs text-muted">Not analyzed</p>
                          )}
                        </div>
                      )
                    })}
                </div>

                {h.note?.notes && <p className="mt-3 border-t border-border pt-2 text-sm text-muted">“{h.note.notes}”</p>}

                <div className="mt-3 flex gap-2">
                  <Link to={`/scans/${h.scan.id}`} className="btn-ghost px-2.5 py-1.5 text-xs">
                    <FileText className="h-3.5 w-3.5" /> Open diagnostic viewer
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </AppShell>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium text-fg">{v}</dd>
    </div>
  )
}
