/**
 * Mock API — one function per endpoint documented in `../API_ROUTES.md`.
 *
 * Everything resolves from `src/data/mockDb.ts` after a short simulated
 * latency. To point at a real backend, set `VITE_API_BASE` and replace the
 * bodies with `fetch(`${BASE}${path}`)` calls — the return shapes already
 * match the contract, so components never change.
 */
import {
  addPatient,
  createUploadedScan,
  currentUser,
  dashboardStats,
  finalizeNote,
  finishAnalysis,
  noteByScan,
  patientById,
  patients,
  resultByScan,
  scanById,
  scansForPatient,
} from '../data/mockDb'
import type { AIResult, ClinicalNote, DashboardStats, Eye, Patient, QueueItem, Scan } from '../types'

export const API_BASE = import.meta.env.VITE_API_BASE ?? '' // '' → use mocks
export const USING_MOCKS = API_BASE === ''

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function mock<T>(value: T, ms = 260): Promise<T> {
  await delay(ms)
  return structuredClone(value)
}

/* ---------------- patients ---------------- */
export const patientsApi = {
  // POST /api/patients — adds to the review queue
  create: (body: Omit<Patient, 'id' | 'mrn' | 'created_at'> & { mrn?: string }) => {
    const patient: Patient = {
      ...body,
      id: `p-${Date.now()}`,
      mrn: body.mrn?.trim() || `MRN-${Math.floor(10000 + Math.random() * 90000)}`,
      created_at: new Date().toISOString(),
    }
    addPatient(patient)
    return mock(patient, 400)
  },
}

/* ---------------- scans & inference ---------------- */
export const scansApi = {
  // POST /api/scans/upload
  upload: (body: { patient_id: string; eyes: Eye[] }) => {
    const scan = createUploadedScan(body.patient_id, body.eyes, currentUser.id)
    return mock<{ scan_id: string; status: Scan['status'] }>({ scan_id: scan.id, status: scan.status }, 900)
  },
  // POST /api/scans/:id/analyze
  analyze: (id: string) => {
    finishAnalysis(id)
    const scan = scanById(id)
    return mock<{ scan_id: string; status: Scan['status'] }>({ scan_id: id, status: scan?.status ?? 'ANALYZING' }, 1200)
  },
  // GET /api/scans/:id/result
  result: (scanId: string) => mock<AIResult | null>(resultByScan(scanId)),
  // GET /api/scans/queue — every patient, with their most recent scan (if any), priority-sorted
  queue: async (): Promise<QueueItem[]> => {
    const items: QueueItem[] = patients.map((patient) => {
      const latest = scansForPatient(patient.id)[0] ?? null
      return {
        patient,
        scan: latest,
        result: latest ? resultByScan(latest.id) : null,
        note: latest ? noteByScan(latest.id) : null,
      }
    })
    const sorted = items.sort((a, b) => {
      const sev = (b.scan?.priority_severity ?? -1) - (a.scan?.priority_severity ?? -1)
      if (sev !== 0) return sev
      const timeA = a.scan ? +new Date(a.scan.upload_timestamp) : 0
      const timeB = b.scan ? +new Date(b.scan.upload_timestamp) : 0
      return timeA - timeB
    })
    return mock(sorted)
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
  }) => mock<ClinicalNote>(finalizeNote(body), 450),
}

/* ---------------- dashboard ---------------- */
export const dashboardApi = {
  stats: (): Promise<DashboardStats> => mock(dashboardStats),
}
