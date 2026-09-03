import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  FileDown,
  PenLine,
  CheckCircle2,
  Sparkles,
  Crosshair,
  Loader2,
} from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import ErrorBoundary from '../components/ErrorBoundary'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import ConfidenceBar from '../components/ui/ConfidenceBar'
import Fundus from '../components/Fundus'
import EyeViewer from '../components/eye/EyeViewer'
import { useAsync } from '../lib/hooks'
import { EYE_LABEL, formatDateTime, pct } from '../lib/format'
import { generateReport } from '../lib/report'
import { scansApi, notesApi } from '../api/client'
import { FINAL_DIAGNOSIS_OPTIONS } from '../data/mockDb'
import { LESION_META, SEVERITY_LABEL, type ClinicalNote, type Eye } from '../types'

export default function DiagnosticViewer() {
  const { id = '' } = useParams()
  const { data, loading, error } = useAsync(() => scansApi.detail(id), [id])

  const lead = (
    <Link to="/queue" className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Back to queue">
      <ArrowLeft className="h-4 w-4" />
    </Link>
  )

  if (loading) return <AppShell title="Diagnostic Viewer" lead={lead}><Spinner label="Loading scan…" /></AppShell>
  if (error) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message={error} /></AppShell>
  if (!data)
    return (
      <AppShell title="Scan not found" lead={lead}>
        <div className="panel"><EmptyState title="Scan not found" hint="This scan ID isn't in the prototype dataset." /></div>
      </AppShell>
    )

  return <ViewerBody detail={data} lead={lead} />
}

type Detail = NonNullable<Awaited<ReturnType<typeof scansApi.detail>>>

function ViewerBody({ detail, lead }: { detail: Detail; lead: ReactNode }) {
  const { scan, patient, result } = detail
  const availableEyes = (result ? (Object.keys(result.eyes) as Eye[]) : scan.eyes)
  const [eye, setEye] = useState<Eye>(availableEyes[0] ?? 'OD')
  const [activeLesionId, setActiveLesionId] = useState<string | null>(null)
  const [hoveredLesionId, setHoveredLesionId] = useState<string | null>(null)

  const [note, setNote] = useState<ClinicalNote | null>(detail.note)
  const eyeResult = result?.eyes[eye] ?? null

  return (
    <AppShell
      bleed
      lead={lead}
      title={`${patient.last_name}, ${patient.first_name}`}
      actions={
        <>
          <span className="mono-id hidden md:inline">{scan.id}</span>
          <Link to={`/patients/${patient.id}`} className="btn-ghost hidden sm:inline-flex">
            Patient history
          </Link>
        </>
      }
    >
      <div className="flex h-full flex-col">
        {/* meta strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-surface px-4 py-2 text-xs text-muted lg:px-6">
          <span>{patient.mrn}</span>
          <span>Imaged {formatDateTime(scan.upload_timestamp)}</span>
          <span>by {scan.uploaded_by_name}</span>
          {result && <span>· {result.ai_version}</span>}
          {note && (
            <span className="ml-auto inline-flex items-center gap-1 font-medium text-success">
              <CheckCircle2 className="h-3.5 w-3.5" /> Signed · {note.doctor_name}
            </span>
          )}
        </div>

        {!result ? (
          <div className="panel m-4">
            <EmptyState
              icon={<Loader2 className="h-8 w-8 animate-spin" />}
              title="Analysis in progress"
              hint="This scan hasn't finished processing. Check back shortly."
            />
          </div>
        ) : (
          <>
            {/* triptych */}
            <div className="grid flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[1fr_1fr_320px] lg:gap-3 lg:p-4">
              {/* pane 1 — fundus */}
              <section className="panel flex min-h-[360px] flex-col overflow-hidden lg:min-h-0">
                <PaneHeader title="Fundus photograph" sub={EYE_LABEL[eye]} />
                <div className="flex-1 p-2">
                  {eyeResult && (
                    <Fundus
                      result={eyeResult}
                      lesions={eyeResult.lesions}
                      activeLesionId={activeLesionId}
                      onHoverLesion={setHoveredLesionId}
                      onSelectLesion={setActiveLesionId}
                    />
                  )}
                </div>
              </section>

              {/* pane 2 — 3D eye */}
              <section className="panel flex min-h-[360px] flex-col overflow-hidden lg:min-h-0">
                <PaneHeader title="3D lesion map" sub="anatomical cutaway" />
                <div className="flex-1 p-2">
                  <ErrorBoundary label="The 3D eye failed to render">
                    <EyeViewer
                      result={result}
                      eye={eye}
                      onEyeChange={(e) => {
                        setEye(e)
                        setActiveLesionId(null)
                        setHoveredLesionId(null)
                      }}
                      activeLesionId={activeLesionId}
                      hoveredLesionId={hoveredLesionId}
                      onHoverLesion={setHoveredLesionId}
                      onSelectLesion={setActiveLesionId}
                    />
                  </ErrorBoundary>
                </div>
              </section>

              {/* pane 3 — findings */}
              <section className="panel flex min-h-[360px] flex-col overflow-hidden lg:min-h-0">
                <PaneHeader title="AI findings" sub={`${eyeResult?.lesions.length ?? 0} lesions`} />
                <div className="flex-1 overflow-y-auto p-3">
                  {eyeResult && (
                    <>
                      <div className="rounded-md border border-border bg-surface-2 p-3">
                        <div className="flex items-center justify-between">
                          <SeverityBadge score={eyeResult.severity} variant="long" />
                        </div>
                        <ConfidenceBar value={eyeResult.confidence} className="mt-3" />
                      </div>

                      <ul className="mt-3 space-y-1.5 text-[13px] text-fg">
                        {eyeResult.ai_findings.map((f) => (
                          <li key={f} className="flex gap-2">
                            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <p className="mt-4 stat-label">Detected lesions</p>
                      <ul className="mt-1.5 space-y-1">
                        {eyeResult.lesions.length === 0 && (
                          <li className="text-xs text-muted">None detected in this eye.</li>
                        )}
                        {eyeResult.lesions.map((l) => {
                          const meta = LESION_META[l.type]
                          const active = l.id === activeLesionId
                          return (
                            <li key={l.id}>
                              <button
                                type="button"
                                onMouseEnter={() => setHoveredLesionId(l.id)}
                                onMouseLeave={() => setHoveredLesionId(null)}
                                onClick={() => setActiveLesionId(active ? null : l.id)}
                                className={`flex w-full items-center gap-2 rounded-sm border px-2 py-1.5 text-left text-xs transition-colors ${
                                  active
                                    ? 'border-primary bg-primary/5'
                                    : hoveredLesionId === l.id
                                      ? 'border-border bg-surface-2'
                                      : 'border-transparent hover:bg-surface-2'
                                }`}
                              >
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: meta.hex }} />
                                <span className="flex-1 font-medium text-fg">{meta.label}</span>
                                <span className="font-mono text-[11px] text-muted">{pct(l.confidence)}</span>
                                {active && <Crosshair className="h-3 w-3 text-primary" />}
                              </button>
                              {active && <p className="px-2 py-1 text-[11px] leading-snug text-muted">{meta.blurb}</p>}
                            </li>
                          )
                        })}
                      </ul>
                    </>
                  )}
                </div>
              </section>
            </div>

            {/* finalization bar */}
            <Finalization
              scanId={scan.id}
              detail={detail}
              note={note}
              onSigned={setNote}
            />
          </>
        )}
      </div>
    </AppShell>
  )
}

function PaneHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border px-3 py-2">
      <h2 className="text-[13px] font-semibold">{title}</h2>
      {sub && <span className="text-[11px] text-muted">{sub}</span>}
    </div>
  )
}

function Finalization({
  scanId,
  detail,
  note,
  onSigned,
}: {
  scanId: string
  detail: Detail
  note: ClinicalNote | null
  onSigned: (n: ClinicalNote) => void
}) {
  const worst = detail.result
    ? (Math.max(...Object.values(detail.result.eyes).map((e) => e!.severity)))
    : 0
  const [agrees, setAgrees] = useState(note?.agrees_with_ai ?? true)
  const [dx, setDx] = useState(note?.final_diagnosis ?? SEVERITY_LABEL[worst as 0 | 1 | 2 | 3 | 4])
  const [text, setText] = useState(note?.notes ?? '')
  const [busy, setBusy] = useState(false)

  const sign = async () => {
    setBusy(true)
    const signed = await notesApi.finalize({
      scan_id: scanId,
      agrees_with_ai: agrees,
      final_diagnosis: dx,
      notes: text,
    })
    onSigned(signed)
    setBusy(false)
  }

  const report = () =>
    generateReport({ scan: detail.scan, patient: detail.patient, result: detail.result, note })

  return (
    <div className="border-t border-border bg-surface px-4 py-3 lg:px-6">
      <div className="grid gap-3 lg:grid-cols-[220px_160px_1fr_auto] lg:items-end">
        <div>
          <label htmlFor="dx" className="stat-label">
            Final diagnosis
          </label>
          <select
            id="dx"
            value={dx}
            onChange={(e) => setDx(e.target.value)}
            disabled={!!note}
            className="field mt-1"
          >
            {FINAL_DIAGNOSIS_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <span className="stat-label">AI concordance</span>
          <div className="mt-1 flex rounded-sm border border-border p-0.5 text-xs">
            {(['agree', 'override'] as const).map((v) => {
              const on = (v === 'agree') === agrees
              return (
                <button
                  key={v}
                  type="button"
                  disabled={!!note}
                  onClick={() => setAgrees(v === 'agree')}
                  className={`flex-1 rounded-[4px] px-2 py-1.5 font-medium capitalize transition-colors ${
                    on ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'
                  }`}
                >
                  {v}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="stat-label">
            Clinical notes
          </label>
          <textarea
            id="notes"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!!note}
            rows={2}
            placeholder="Dilated exam findings, plan, follow-up interval…"
            className="field mt-1 resize-none"
          />
        </div>

        <div className="flex gap-2 lg:flex-col">
          {!note ? (
            <button type="button" className="btn-primary whitespace-nowrap" onClick={sign} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
              Sign &amp; finalize
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-success/40 bg-success/5 px-3 py-2 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" /> Finalized
            </span>
          )}
          <button type="button" className="btn-ghost whitespace-nowrap" onClick={report}>
            <FileDown className="h-4 w-4" /> Report
          </button>
        </div>
      </div>
      {note && (
        <p className="mt-2 text-[11px] text-muted">
          Signed by {note.doctor_name} · {formatDateTime(note.timestamp)} — reopen from the patient
          record to amend.
        </p>
      )}
    </div>
  )
}
