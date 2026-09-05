import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud, CheckCircle2, AlertTriangle, X, Loader2, Eye } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { patients } from '../data/mockDb'
import { scansApi } from '../api/client'
import { EYE_LABEL } from '../lib/format'
import type { Eye as EyeT } from '../types'

interface DropState {
  file: File | null
  preview: string | null
  checks: { label: string; pass: boolean }[] | null
  checking: boolean
}

const EMPTY: DropState = { file: null, preview: null, checks: null, checking: false }

function fakeQuality(name: string): { label: string; pass: boolean }[] {
  // deterministic-ish from filename length so the demo is stable
  const n = name.length
  return [
    { label: 'In focus (no motion blur)', pass: n % 7 !== 0 },
    { label: 'Even illumination', pass: n % 5 !== 1 },
    { label: 'Disc + macula centred', pass: n % 4 !== 3 },
    { label: 'Field of view ≥ 45°', pass: true },
  ]
}

export default function Upload() {
  const navigate = useNavigate()
  const [patientId, setPatientId] = useState('')
  const [od, setOd] = useState<DropState>(EMPTY)
  const [os, setOs] = useState<DropState>(EMPTY)
  const [submitting, setSubmitting] = useState(false)

  const set = { OD: setOd, OS: setOs } as const
  const state = { OD: od, OS: os } as const

  const handleFiles = (eye: EyeT, files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const preview = URL.createObjectURL(file)
    set[eye]({ file, preview, checks: null, checking: true })
    setTimeout(() => {
      set[eye]((s) => ({ ...s, checking: false, checks: fakeQuality(file.name) }))
    }, 900)
  }

  const anyImage = od.file || os.file
  const blocking = useMemo(() => {
    const bad = (s: DropState) => s.checks?.some((c) => !c.pass)
    return bad(od) || bad(os)
  }, [od, os])

  const canSubmit = patientId && anyImage && !od.checking && !os.checking && !submitting

  const submit = async () => {
    setSubmitting(true)
    const eyes = [od.file && 'OD', os.file && 'OS'].filter(Boolean) as EyeT[]
    await scansApi.upload({ patient_id: patientId, eyes })
    const { scan_id } = { scan_id: 's-1042' } // prototype: route to a populated scan
    await scansApi.analyze(scan_id)
    navigate(`/scans/${scan_id}`)
  }

  return (
    <AppShell title="Upload Scan">
      <div className="max-w-4xl">
        <p className="max-w-prose text-sm text-muted">
          Select a patient, then drop the fundus photograph for each eye. Images are quality-checked
          before they're queued for AI analysis.
        </p>

        {/* patient picker */}
        <div className="panel mt-5 p-4">
          <label htmlFor="patient" className="stat-label block">
            Patient
          </label>
          <select
            id="patient"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="field mt-1.5 max-w-md"
          >
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.last_name}, {p.first_name} — {p.mrn}
              </option>
            ))}
          </select>
        </div>

        {/* two drop zones */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(['OD', 'OS'] as EyeT[]).map((eye) => (
            <DropZone key={eye} eye={eye} state={state[eye]} onFiles={(f) => handleFiles(eye, f)} onClear={() => set[eye](EMPTY)} />
          ))}
        </div>

        {blocking && (
          <div className="panel mt-4 border-warning/40 bg-warning/5 p-3 text-sm text-warning">
            <AlertTriangle className="mr-1.5 inline h-4 w-4" />
            One or more images failed a quality check. You can still submit, but the model may flag
            the scan as ungradable.
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={!canSubmit} onClick={submit}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            {submitting ? 'Submitting for analysis…' : 'Submit for analysis'}
          </button>
          {!patientId && <span className="text-xs text-muted">Select a patient to continue.</span>}
          {patientId && !anyImage && <span className="text-xs text-muted">Add at least one image.</span>}
        </div>
      </div>
    </AppShell>
  )
}

function DropZone({
  eye,
  state,
  onFiles,
  onClear,
}: {
  eye: EyeT
  state: DropState
  onFiles: (f: FileList | null) => void
  onClear: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Eye className="h-4 w-4 text-primary" /> {EYE_LABEL[eye]}
        </span>
        {state.file && (
          <button type="button" onClick={onClear} className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Remove image">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {!state.file ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            onFiles(e.dataTransfer.files)
          }}
          className={`flex min-h-[200px] w-full flex-col items-center justify-center gap-2 px-6 py-10 text-center text-sm transition-colors ${
            over ? 'bg-primary/5 text-primary' : 'text-muted hover:bg-surface-2'
          }`}
        >
          <UploadCloud className="h-7 w-7" />
          Drag a fundus image here, or click to browse
          <span className="text-xs">JPEG, PNG or DICOM · up to 40 MB</span>
        </button>
      ) : (
        <div className="p-4">
          <div className="flex gap-4">
            <img
              src={state.preview!}
              alt={`${eye} fundus preview`}
              className="h-24 w-24 shrink-0 rounded-md object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{state.file.name}</p>
              <p className="text-xs text-muted">{(state.file.size / 1_048_576).toFixed(1)} MB</p>

              {state.checking && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running quality checks…
                </p>
              )}

              {state.checks && (
                <ul className="mt-2 space-y-1">
                  {state.checks.map((c) => (
                    <li key={c.label} className="flex items-center gap-1.5 text-xs">
                      {c.pass ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                      )}
                      <span className={c.pass ? 'text-muted' : 'text-warning'}>{c.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.dcm"
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
    </div>
  )
}
