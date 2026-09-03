/**
 * Mock API — one function per endpoint documented in `../API_ROUTES.md`.
 *
 * Everything resolves from `src/data/mockDb.ts` after a short simulated
 * latency. To point at a real backend, set `VITE_API_BASE` and replace the
 * bodies with `fetch(`${BASE}${path}`)` calls — the return shapes already
 * match the contract, so components never change.
 */
import {
  activity,
  clinicalNotes,
  currentUser,
  dashboardStats,
  noteByScan,
  patientById,
  patients,
  resultByScan,
  scanById,
  scans,
  scansForPatient,
  users,
} from '../data/mockDb'
import type {
  ActivityEvent,
  AIResult,
  ClinicalNote,
  DashboardStats,
  Eye,
  Patient,
  QueueItem,
  Scan,
  SeverityScore,
} from '../types'

export const API_BASE = import.meta.env.VITE_API_BASE ?? '' // '' → use mocks
export const USING_MOCKS = API_BASE === ''

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function mock<T>(value: T, ms = 260): Promise<T> {
  await delay(ms)
  return structuredClone(value)
}

/* ---------------- auth ---------------- */
export const auth = {
  // POST /api/auth/login
  login: (email: string) =>
    mock({ token: 'mock.jwt.token', user: users.find((u) => u.email === email) ?? currentUser }),
  // POST /api/auth/logout
  logout: () => mock({ ok: true }),
  me: () => mock(currentUser),
}

/* ---------------- patients ---------------- */
export const patientsApi = {
  // GET /api/patients?q=&page=
  list: async (opts: { q?: string; page?: number; pageSize?: number } = {}) => {
    const { q = '', page = 1, pageSize = 20 } = opts
    const needle = q.trim().toLowerCase()
    const filtered = patients.filter((p) =>
      !needle
        ? true
        : `${p.first_name} ${p.last_name} ${p.mrn}`.toLowerCase().includes(needle),
    )
    const start = (page - 1) * pageSize
    return mock({
      data: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    })
  },
  // GET /api/patients/:id  (includes scan history)
  get: (id: string) => {
    const patient = patientById(id)
    if (!patient) return mock<null>(null)
    const history = scansForPatient(id).map((scan) => ({
      scan,
      result: resultByScan(scan.id),
      note: noteByScan(scan.id),
    }))
    return mock({ patient, history })
  },
  // POST /api/patients
  create: (body: Omit<Patient, 'id' | 'created_at'>) =>
    mock<Patient>({ ...body, id: `p-new-${Date.now()}`, created_at: new Date().toISOString() }),
  // PUT /api/patients/:id
  update: (id: string, body: Partial<Patient>) =>
    mock<Patient>({ ...(patientById(id) as Patient), ...body }),
}

/* ---------------- scans & inference ---------------- */
export const scansApi = {
  // POST /api/scans/upload
  upload: (_body: { patient_id: string; eyes: Eye[] }) =>
    mock<{ scan_id: string; status: Scan['status'] }>(
      { scan_id: `s-new-${Date.now()}`, status: 'PENDING' },
      600,
    ),
  // POST /api/scans/:id/analyze
  analyze: (id: string) => mock<{ scan_id: string; status: Scan['status'] }>({ scan_id: id, status: 'ANALYZING' }, 500),
  // GET /api/scans/:id/result
  result: (scanId: string) => mock<AIResult | null>(resultByScan(scanId)),
  // GET /api/scans/queue  (pending review, priority-sorted)
  queue: async (): Promise<QueueItem[]> => {
    const items = scans
      .filter((s) => s.status !== 'PENDING' || true) // include everything not yet finalized
      .filter((s) => !clinicalNotes.some((n) => n.scan_id === s.id))
      .map((scan) => ({
        scan,
        patient: patientById(scan.patient_id) as Patient,
        result: resultByScan(scan.id),
      }))
      .sort((a, b) => {
        const sev = (b.scan.priority_severity ?? -1) - (a.scan.priority_severity ?? -1)
        if (sev !== 0) return sev
        return +new Date(a.scan.upload_timestamp) - +new Date(b.scan.upload_timestamp)
      })
    return mock(items)
  },
  // convenience for the diagnostic viewer
  detail: (scanId: string) => {
    const scan = scanById(scanId)
    if (!scan) return mock<null>(null)
    return mock({
      scan,
      patient: patientById(scan.patient_id) as Patient,
      result: resultByScan(scanId),
      note: noteByScan(scanId),
    })
  },
}

/* ---------------- clinical notes ---------------- */
export const notesApi = {
  // part of the "Sign & Finalize" action in the viewer
  finalize: (body: {
    scan_id: string
    agrees_with_ai: boolean
    final_diagnosis: string
    notes: string
  }) =>
    mock<ClinicalNote>(
      {
        id: `note-${body.scan_id}`,
        scan_id: body.scan_id,
        doctor_id: currentUser.id,
        doctor_name: currentUser.name,
        agrees_with_ai: body.agrees_with_ai,
        final_diagnosis: body.final_diagnosis,
        notes: body.notes,
        timestamp: new Date().toISOString(),
      },
      450,
    ),
}

/* ---------------- reports ---------------- */
export const reportsApi = {
  // POST /api/reports/generate  → returns id
  generate: (scanId: string) => mock<{ report_id: string }>({ report_id: `rpt-${scanId}` }, 700),
  // GET /api/reports/:id/download — handled client-side in lib/report.ts
}

/* ---------------- dashboard ---------------- */
export const dashboardApi = {
  stats: (): Promise<DashboardStats> => mock(dashboardStats),
  activity: (): Promise<ActivityEvent[]> => mock(activity),
}

export const severityHelpers = {
  worstOf: (r: AIResult | null): SeverityScore | null => {
    if (!r) return null
    const vals = Object.values(r.eyes).map((e) => e!.severity)
    return vals.length ? (Math.max(...vals) as SeverityScore) : null
  },
}
