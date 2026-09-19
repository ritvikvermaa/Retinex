import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronRight,
  FileDown,
  PenLine,
  CheckCircle2,
  Crosshair,
  Loader2,
} from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import ErrorBoundary from '../components/ErrorBoundary'
import HoldButton from '../components/ui/HoldButton'
import { Spinner, ErrorNote, EmptyState } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import ConfidenceBar from '../components/ui/ConfidenceBar'
import Fundus from '../components/Fundus'
import EyeViewer from '../components/eye/EyeViewer'
import { useAsync } from '../lib/hooks'
import { age, EYE_SHORT, formatDate, formatDateTime, fullName, pct, yearsSince } from '../lib/format'
import { generateReport } from '../lib/report'
import { scansApi, notesApi } from '../api/client'
import { FINAL_DIAGNOSIS_OPTIONS } from '../data/mockDb'
import { LESION_META, SEVERITY_LABEL, type AIResult, type ClinicalNote, type Eye, type EyeResult } from '../types'
import { isRealImageId } from '../lib/auth'
import RealDiagnosticViewer from './RealDiagnosticViewer'

export default function DiagnosticViewer() {
  const { id = '' } = useParams()

  // Real (real backend/MATLAB/Python) results use crypto.randomUUID() image
  // ids, which never collide with the mock demo's "s-<timestamp>" scan ids
  // -- route to the real viewer without touching the mock path below at all.
  if (isRealImageId(id)) {
    return <RealDiagnosticViewer imageId={id} />
  }

  const { data, loading, error } = useAsync(() => scansApi.detail(id), [id])

  const lead = (
    <Link to="/dashboard" className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Back to dashboard">
      <ArrowLeft className="h-4 w-4" />
    </Link>
  )

  if (loading) return <AppShell title="Diagnostic Viewer" lead={lead}><Spinner label="Loading scan…" /></AppShell>
  if (error) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message={error} /></AppShell>
  if (!data)
    return (
      <AppShell title="Scan not found" lead={lead}>
        <div className="panel"><EmptyState title="Scan not found" hint="This scan ID doesn't exist." /></div>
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

  const queue = useAsync(() => scansApi.queue(), [])
  const nextScanId = useMemo(() => {
    if (!queue.data) return null
    const withScan = queue.data.filter((q) => q.scan !== null)
    const idx = withScan.findIndex((q) => q.scan!.id === scan.id)
    const after = idx !== -1 ? withScan.slice(idx + 1).find((q) => q.note === null) : undefined
    if (after) return after.scan!.id
    const anyUnscreened = withScan.find((q) => q.note === null && q.scan!.id !== scan.id)
    return anyUnscreened?.scan!.id ?? null
  }, [queue.data, scan.id])

  return (
    <AppShell
      bleed
      lead={lead}
      title={fullName(patient)}
      actions={<span className="mono-id hidden md:inline">{scan.id}</span>}
    >
      <div className="flex h-full flex-col">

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
            <div className="grid flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[280px_1fr_320px] lg:gap-3 lg:p-4">
              {/* pane 1 — patient details */}
              <section className="panel flex min-h-[280px] flex-col overflow-hidden lg:min-h-0">
                <PaneHeader title="Patient details" sub={patient.mrn} />
                <div className="flex-1 overflow-y-auto p-4">
                  <p className="text-base font-semibold text-fg">{fullName(patient)}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {patient.sex === 'M' ? 'Male' : 'Female'} · {age(patient.date_of_birth)}y
                  </p>

                  <dl className="mt-5 space-y-4 text-sm">
                    <div>
                      <dt className="stat-label">Date of birth</dt>
                      <dd className="mt-0.5 text-fg">{formatDate(patient.date_of_birth)}</dd>
                    </div>
                    <div>
                      <dt className="stat-label">Diabetic since</dt>
                      <dd className="mt-0.5 text-fg">
                        {formatDate(patient.diabetic_since)} · {yearsSince(patient.diabetic_since)}y
                      </dd>
                    </div>
                    <div>
                      <dt className="stat-label">Phone</dt>
                      <dd className="mt-0.5 text-fg">{patient.phone ?? '—'}</dd>
                    </div>
                  </dl>
                </div>
              </section>

              {/* pane 2 — imaging: fundus/Grad-CAM or 3D lesion map, with OD/OS switch */}
              <ImagingPane
                result={result}
                eyeResult={eyeResult}
                eye={eye}
                availableEyes={availableEyes}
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
                        {eyeResult.ai_findings.map((f, i) => (
                          <li key={f} className="flex gap-2">
                            <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                              {i + 1}
                            </span>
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
              nextScanId={nextScanId}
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

function ImagingPane({
  result,
  eyeResult,
  eye,
  availableEyes,
  onEyeChange,
  activeLesionId,
  hoveredLesionId,
  onHoverLesion,
  onSelectLesion,
}: {
  result: AIResult
  eyeResult: EyeResult | null
  eye: Eye
  availableEyes: Eye[]
  onEyeChange: (e: Eye) => void
  activeLesionId: string | null
  hoveredLesionId: string | null
  onHoverLesion: (id: string | null) => void
  onSelectLesion: (id: string | null) => void
}) {
  const [mode, setMode] = useState<'fundus' | '3d'>('fundus')

  return (
    <section className="panel flex min-h-[420px] flex-col overflow-hidden lg:min-h-0">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center rounded-md border border-border p-0.5 text-xs">
          {(['fundus', '3d'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-[5px] px-2.5 py-1 font-medium transition-colors ${
                mode === m ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {m === 'fundus' ? 'Fundus' : '3D lesion map'}
            </button>
          ))}
        </div>

        {availableEyes.length > 1 && (
          <div className="flex items-center rounded-md border border-border p-0.5 text-xs">
            {availableEyes.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => onEyeChange(e)}
                className={`rounded-[5px] px-2.5 py-1 font-medium transition-colors ${
                  e === eye ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'
                }`}
              >
                {EYE_SHORT[e]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 p-2">
        {mode === '3d' ? (
          <ErrorBoundary label="The 3D eye failed to render">
            <EyeViewer
              result={result}
              eye={eye}
              onEyeChange={onEyeChange}
              activeLesionId={activeLesionId}
              hoveredLesionId={hoveredLesionId}
              onHoverLesion={onHoverLesion}
              onSelectLesion={onSelectLesion}
              hideEyeToggle
            />
          </ErrorBoundary>
        ) : eyeResult ? (
          <Fundus
            result={eyeResult}
            lesions={eyeResult.lesions}
            activeLesionId={activeLesionId}
            onHoverLesion={onHoverLesion}
            onSelectLesion={onSelectLesion}
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted">No result for this eye.</div>
        )}
      </div>
    </section>
  )
}

function Finalization({
  scanId,
  detail,
  note,
  onSigned,
  nextScanId,
}: {
  scanId: string
  detail: Detail
  note: ClinicalNote | null
  onSigned: (n: ClinicalNote) => void
  nextScanId: string | null
}) {
  const navigate = useNavigate()
  const worst = detail.result
    ? (Math.max(...Object.values(detail.result.eyes).map((e) => e!.severity)))
    : 0
  const [agrees, setAgrees] = useState(note?.agrees_with_ai ?? true)
  const [dx, setDx] = useState(note?.final_diagnosis ?? SEVERITY_LABEL[worst as 0 | 1 | 2 | 3 | 4])
  const [text, setText] = useState(note?.notes ?? '')
  const [busy, setBusy] = useState(false)

  const notesRequired = dx === 'Other'
  const canSign = !busy && (!notesRequired || !!text.trim())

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
    <div className="border-t border-border bg-surface px-4 py-4 lg:px-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="dx" className="stat-label">
            Final diagnosis
          </label>
          <select
            id="dx"
            value={dx}
            onChange={(e) => setDx(e.target.value)}
            disabled={!!note}
            className="field mt-1.5"
          >
            {FINAL_DIAGNOSIS_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <span className="stat-label">AI concordance</span>
          <div className="mt-1.5 flex rounded-sm border border-border p-0.5 text-xs">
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
      </div>

      <div className="mt-4">
        <label htmlFor="notes" className="stat-label">
          Clinical notes {notesRequired && <span className="text-danger">*</span>}
        </label>
        <textarea
          id="notes"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!!note}
          rows={2}
          placeholder="Dilated exam findings, plan, follow-up interval…"
          className="field mt-1.5 resize-none"
        />
        {notesRequired && !note && (
          <p className="mt-1 text-[11px] text-muted">Required because the diagnosis is "Other".</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {!note ? (
          <HoldButton
            doneLabel="Finalized"
            icon={<PenLine className="h-4 w-4" />}
            doneIcon={<CheckCircle2 className="h-4 w-4" />}
            backgroundColor="rgb(var(--c-surface-2))"
            fillColor="rgb(var(--c-primary))"
            textColor="rgb(var(--c-fg))"
            fillTextColor="rgb(var(--c-primary-fg))"
            size="md"
            radius={6}
            fillDirection="right"
            holdTime={1400}
            releaseTime={200}
            pressScale={0.97}
            wave
            waveAmplitude={6}
            glow
            resetAfter={0}
            disabled={!canSign}
            onHold={sign}
          >
            Hold to sign &amp; finalize
          </HoldButton>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-success/40 bg-success/5 px-3 py-2 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4" /> Finalized
          </span>
        )}
        {note && (
          <button type="button" className="btn-ghost whitespace-nowrap" onClick={report}>
            <FileDown className="h-4 w-4" /> Report
          </button>
        )}
        <button
          type="button"
          className="btn-ghost whitespace-nowrap"
          onClick={() => nextScanId && navigate(`/scans/${nextScanId}`)}
          disabled={!nextScanId}
          title={nextScanId ? undefined : 'No more patients awaiting review'}
        >
          Next patient <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {note && (
        <p className="mt-2 text-right text-[11px] text-muted">
          Signed by {note.doctor_name} · {formatDateTime(note.timestamp)}.
        </p>
      )}
    </div>
  )
}
