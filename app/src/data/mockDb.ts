/**
 * Frontend-only mock database. Every value is hardcoded here; the mock API
 * layer in `src/api/client.ts` returns the exact shapes documented in
 * `../API_ROUTES.md`, so a real backend drops in via `VITE_API_BASE`.
 *
 * Fundus + Grad-CAM imagery is generated procedurally at render time from the
 * `seed` on each eye result (see `components/Fundus.tsx`) — no binary assets.
 */
import type {
  AIResult,
  ClinicalNote,
  DashboardStats,
  Eye,
  Lesion,
  LesionType,
  Patient,
  Scan,
  SeverityScore,
  User,
} from '../types'

/* ---------------------------------------------------------------- *
 * deterministic PRNG so lesion layouts are stable across reloads
 * ---------------------------------------------------------------- */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const now = new Date('2026-09-02T09:15:00')
const iso = (d: Date) => d.toISOString()
const minsAgo = (m: number) => iso(new Date(now.getTime() - m * 60_000))
const daysAgo = (d: number) => iso(new Date(now.getTime() - d * 86_400_000))

/* ---------------------------------------------------------------- *
 * Users
 * ---------------------------------------------------------------- */
export const users: User[] = [
  { id: 'u-003', email: 'p.nair@clinic.example', name: 'Priya Nair', role: 'TECHNICIAN', created_at: daysAgo(200) },
  { id: 'u-004', email: 'admin@clinic.example', name: 'Deepak Verma', role: 'ADMIN', created_at: daysAgo(500) },
]

/** the signed-in user for this session */
export const currentUser = users[0]

/* ---------------------------------------------------------------- *
 * Patients
 * ---------------------------------------------------------------- */
export const patients: Patient[] = [
  { id: 'p-001', mrn: 'MRN-48213', first_name: 'Om', last_name: 'Prakash', sex: 'M', date_of_birth: '1958-04-11', diabetic_since: '2005-01-01', phone: '+91 98120 44521', created_at: daysAgo(96) },
  { id: 'p-002', mrn: 'MRN-71904', first_name: 'Kamla', last_name: 'Devi', sex: 'F', date_of_birth: '1954-09-23', diabetic_since: '2010-06-01', phone: '+91 94160 78832', created_at: daysAgo(140) },
  { id: 'p-003', mrn: 'MRN-33520', first_name: 'Tara', last_name: 'Chand', sex: 'M', date_of_birth: '1949-12-02', diabetic_since: '1998-03-01', phone: '+91 96500 21943', created_at: daysAgo(220) },
  { id: 'p-004', mrn: 'MRN-90117', first_name: 'Shanti', last_name: 'Devi', sex: 'F', date_of_birth: '1968-02-17', diabetic_since: '2015-11-01', phone: '+91 98765 43201', created_at: daysAgo(61) },
  { id: 'p-005', mrn: 'MRN-11288', first_name: 'Sita', last_name: 'Ram', sex: 'M', date_of_birth: '1962-07-30', diabetic_since: '2009-08-01', phone: '+91 90154 66710', created_at: daysAgo(410) },
  { id: 'p-006', mrn: 'MRN-64470', first_name: 'Radha', last_name: 'Devi', sex: 'F', date_of_birth: '1975-05-19', diabetic_since: '2018-02-01', phone: '+91 92345 11029', created_at: daysAgo(33) },
  { id: 'p-007', mrn: 'MRN-27615', first_name: 'Bhagwan', last_name: 'Das', sex: 'M', date_of_birth: '1944-10-08', diabetic_since: '1993-05-01', phone: '+91 99870 65340', created_at: daysAgo(300) },
  { id: 'p-008', mrn: 'MRN-58033', first_name: 'Phoolwati', last_name: 'Devi', sex: 'F', date_of_birth: '1957-03-14', diabetic_since: '2003-09-01', phone: '+91 97654 32109', created_at: daysAgo(150) },
  { id: 'p-009', mrn: 'MRN-40922', first_name: 'Munshi', last_name: 'Lal', sex: 'M', date_of_birth: '1966-11-27', diabetic_since: '2013-04-01', phone: '+91 93221 87654', created_at: daysAgo(75) },
  { id: 'p-010', mrn: 'MRN-19556', first_name: 'Sushila', last_name: 'Devi', sex: 'F', date_of_birth: '1980-08-05', diabetic_since: '2020-12-01', phone: '+91 98211 34567', created_at: daysAgo(18) },
]

/* ---------------------------------------------------------------- *
 * Lesion synthesis
 * ---------------------------------------------------------------- */
const LESION_MIX: Record<SeverityScore, LesionType[]> = {
  0: [],
  1: ['microaneurysm', 'microaneurysm'],
  2: ['microaneurysm', 'microaneurysm', 'hemorrhage', 'hard_exudate'],
  3: ['microaneurysm', 'hemorrhage', 'hemorrhage', 'hard_exudate', 'soft_exudate'],
  4: ['hemorrhage', 'hemorrhage', 'hard_exudate', 'soft_exudate', 'neovascularization', 'neovascularization'],
}

function makeLesions(seedStr: string, eye: Eye, severity: SeverityScore): Lesion[] {
  let seed = 0
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) | 0
  const rnd = mulberry32(seed)
  const mix = LESION_MIX[severity]
  return mix.map((type, i) => {
    // bias lesions toward the temporal macula / arcades
    const ang = rnd() * Math.PI * 2
    const rad = 0.18 + rnd() * 0.72
    let x = Math.cos(ang) * rad
    const y = Math.sin(ang) * rad * 0.9
    if (type === 'neovascularization') x = (rnd() - 0.5) * 0.3 // NVD near disc
    return {
      id: `${seedStr}-L${i}`,
      eye,
      type,
      x: Math.max(-0.95, Math.min(0.95, x)),
      y: Math.max(-0.9, Math.min(0.9, y)),
      size: 0.4 + rnd() * 0.9,
      confidence: Math.round((0.62 + rnd() * 0.36) * 100) / 100,
    }
  })
}

const AI_FINDINGS: Record<SeverityScore, string[]> = {
  0: ['No referable diabetic retinopathy detected.', 'Vascular arcades intact, no microaneurysms.'],
  1: ['Few microaneurysms in the temporal macula.', 'No hemorrhages or exudates.', 'Below referral threshold — routine recall.'],
  2: ['Multiple microaneurysms and scattered dot hemorrhages.', 'Early hard exudates temporal to fovea.', 'Meets referral threshold.'],
  3: ['Extensive blot hemorrhages in 3 quadrants.', 'Venous beading suspected superonasally.', 'Cotton-wool spots present — urgent referral.'],
  4: ['Neovascularization at and near the optic disc.', 'Pre-retinal hemorrhage inferior arcade.', 'Proliferative disease — same-week ophthalmology.'],
}

/* ---------------------------------------------------------------- *
 * Scans + AI results + notes
 * ---------------------------------------------------------------- */
interface ScanSpec {
  id: string
  patient_id: string
  uploaded_by: string
  minsAgo: number
  status: Scan['status']
  eyes: Partial<Record<Eye, SeverityScore>>
  finalized?: { agrees: boolean; dx: string; notes: string; doctor: string; minsAgo: number }
}

const scanSpecs: ScanSpec[] = [
  { id: 's-1042', patient_id: 'p-002', uploaded_by: 'u-003', minsAgo: 4, status: 'REVIEWED', eyes: { OD: 3, OS: 4 } },
  { id: 's-1041', patient_id: 'p-007', uploaded_by: 'u-003', minsAgo: 26, status: 'REVIEWED', eyes: { OD: 4, OS: 3 } },
  { id: 's-1040', patient_id: 'p-003', uploaded_by: 'u-003', minsAgo: 51, status: 'REVIEWED', eyes: { OD: 2, OS: 3 } },
  { id: 's-1039', patient_id: 'p-001', uploaded_by: 'u-003', minsAgo: 72, status: 'REVIEWED', eyes: { OD: 1, OS: 2 } },
  { id: 's-1038', patient_id: 'p-009', uploaded_by: 'u-003', minsAgo: 88, status: 'REVIEWED', eyes: { OD: 2, OS: 2 } },
  { id: 's-1037', patient_id: 'p-004', uploaded_by: 'u-003', minsAgo: 121, status: 'REVIEWED', eyes: { OD: 0, OS: 1 } },
  { id: 's-1036', patient_id: 'p-005', uploaded_by: 'u-003', minsAgo: 150, status: 'ANALYZING', eyes: { OD: 2, OS: 2 } },
  { id: 's-1035', patient_id: 'p-006', uploaded_by: 'u-003', minsAgo: 168, status: 'PENDING', eyes: { OD: 1, OS: 0 } },
  {
    id: 's-1034',
    patient_id: 'p-008',
    uploaded_by: 'u-003',
    minsAgo: 1440,
    status: 'REVIEWED',
    eyes: { OD: 3, OS: 3 },
    finalized: {
      agrees: true,
      dx: 'Severe NPDR, both eyes',
      notes: 'Concur with AI grading. Referred to retina clinic; anti-VEGF discussed. Repeat imaging 6 weeks.',
      doctor: 'Priya Nair',
      minsAgo: 1390,
    },
  },
  {
    id: 's-1033',
    patient_id: 'p-001',
    uploaded_by: 'u-003',
    minsAgo: 1600,
    status: 'REVIEWED',
    eyes: { OD: 1, OS: 1 },
    finalized: {
      agrees: false,
      dx: 'No DR, both eyes',
      notes: 'Model flagged mild NPDR OD; on dilated review the temporal spots are drusen, not microaneurysms. Downgraded to no DR. Routine 12-month recall.',
      doctor: 'Priya Nair',
      minsAgo: 1550,
    },
  },
  {
    id: 's-1030',
    patient_id: 'p-003',
    uploaded_by: 'u-003',
    minsAgo: 1440 * 21,
    status: 'REVIEWED',
    eyes: { OD: 2, OS: 2 },
    finalized: { agrees: true, dx: 'Moderate NPDR, both eyes', notes: 'Baseline for longitudinal tracking.', doctor: 'Priya Nair', minsAgo: 1440 * 21 - 40 },
  },
  {
    id: 's-1021',
    patient_id: 'p-002',
    uploaded_by: 'u-003',
    minsAgo: 1440 * 34,
    status: 'REVIEWED',
    eyes: { OD: 2, OS: 3 },
    finalized: { agrees: true, dx: 'Moderate→Severe NPDR', notes: 'Progression OS since last visit. Tightened glycaemic control advised.', doctor: 'Priya Nair', minsAgo: 1440 * 34 - 55 },
  },
  {
    id: 's-1005',
    patient_id: 'p-002',
    uploaded_by: 'u-003',
    minsAgo: 1440 * 96,
    status: 'REVIEWED',
    eyes: { OD: 1, OS: 1 },
    finalized: { agrees: true, dx: 'Mild NPDR, both eyes', notes: 'First screening on record.', doctor: 'Priya Nair', minsAgo: 1440 * 96 - 30 },
  },
  {
    id: 's-0994',
    patient_id: 'p-003',
    uploaded_by: 'u-003',
    minsAgo: 1440 * 110,
    status: 'REVIEWED',
    eyes: { OD: 1, OS: 2 },
    finalized: { agrees: true, dx: 'Mild→Moderate NPDR', notes: 'Early changes OS.', doctor: 'Priya Nair', minsAgo: 1440 * 110 - 20 },
  },
]

const worst = (eyes: Partial<Record<Eye, SeverityScore>>): SeverityScore =>
  Math.max(0, ...Object.values(eyes)) as SeverityScore

export const scans: Scan[] = scanSpecs.map((s) => {
  const eyeKeys = Object.keys(s.eyes) as Eye[]
  const uploader = users.find((u) => u.id === s.uploaded_by)!
  return {
    id: s.id,
    patient_id: s.patient_id,
    uploaded_by: s.uploaded_by,
    uploaded_by_name: uploader.name,
    upload_timestamp: minsAgo(s.minsAgo),
    status: s.status,
    eyes: eyeKeys,
    priority_severity: s.status === 'PENDING' ? null : worst(s.eyes),
  }
})

export const aiResults: AIResult[] = scanSpecs
  .filter((s) => s.status !== 'PENDING')
  .map((s) => {
    const eyes: AIResult['eyes'] = {}
    for (const [eye, severity] of Object.entries(s.eyes) as [Eye, SeverityScore][]) {
      const seed = `${s.id}-${eye}`
      eyes[eye] = {
        eye,
        severity,
        confidence: Math.round((0.71 + (severity / 4) * 0.24 + 0.02) * 100) / 100,
        gradcam_url: `procedural:${seed}:gradcam`,
        fundus_url: `procedural:${seed}:fundus`,
        lesions: makeLesions(seed, eye, severity),
        ai_findings: AI_FINDINGS[severity],
      }
    }
    return {
      id: `air-${s.id}`,
      scan_id: s.id,
      ai_version: 'retinex-cnn v3.2.1 (EfficientNet-B4)',
      processed_at: minsAgo(s.minsAgo - 2),
      eyes,
    }
  })

export const clinicalNotes: ClinicalNote[] = scanSpecs
  .filter((s) => s.finalized)
  .map((s) => {
    const f = s.finalized!
    const doctor = users.find((u) => u.name === f.doctor)!
    return {
      id: `note-${s.id}`,
      scan_id: s.id,
      doctor_id: doctor.id,
      doctor_name: f.doctor,
      agrees_with_ai: f.agrees,
      final_diagnosis: f.dx,
      notes: f.notes,
      timestamp: minsAgo(f.minsAgo),
    }
  })

/* ---------------------------------------------------------------- *
 * Dashboard aggregates
 * ---------------------------------------------------------------- */
export const dashboardStats: DashboardStats = {
  pending_reviews: 12,
  scans_today: 45,
  high_risk: 3,
  severity_distribution: { 0: 18, 1: 11, 2: 9, 3: 5, 4: 2 },
  weekly_volume: [
    { week: 'Jul 14', scans: 168, high_risk: 9 },
    { week: 'Jul 21', scans: 182, high_risk: 12 },
    { week: 'Jul 28', scans: 155, high_risk: 7 },
    { week: 'Aug 04', scans: 201, high_risk: 15 },
    { week: 'Aug 11', scans: 224, high_risk: 13 },
    { week: 'Aug 18', scans: 209, high_risk: 11 },
    { week: 'Aug 25', scans: 241, high_risk: 18 },
    { week: 'Sep 01', scans: 96, high_risk: 6 },
  ],
}

/* ---------------------------------------------------------------- *
 * lookups
 * ---------------------------------------------------------------- */
export const patientById = (id: string) => patients.find((p) => p.id === id)
export const scanById = (id: string) => scans.find((s) => s.id === id)
export const resultByScan = (scanId: string) => aiResults.find((r) => r.scan_id === scanId) ?? null
export const noteByScan = (scanId: string) => clinicalNotes.find((n) => n.scan_id === scanId) ?? null
export const scansForPatient = (patientId: string) =>
  scans
    .filter((s) => s.patient_id === patientId)
    .sort((a, b) => +new Date(b.upload_timestamp) - +new Date(a.upload_timestamp))

/** Adds a patient to the in-memory store — persists for this session only (no backend). */
export function addPatient(patient: Patient) {
  patients.push(patient)
  return patient
}

/** Weighted so a fresh upload usually reads mild/healthy, with severe cases rarer — for demo variety. */
function randomSeverity(): SeverityScore {
  const r = Math.random()
  if (r < 0.35) return 0
  if (r < 0.6) return 1
  if (r < 0.8) return 2
  if (r < 0.93) return 3
  return 4
}

/** Creates a new scan for a patient and adds it to the in-memory store (session only, no backend). */
export function createUploadedScan(patientId: string, eyes: Eye[], uploadedById: string): Scan {
  const uploader = users.find((u) => u.id === uploadedById)
  const scan: Scan = {
    id: `s-${Date.now()}`,
    patient_id: patientId,
    uploaded_by: uploadedById,
    uploaded_by_name: uploader?.name ?? 'Unknown',
    upload_timestamp: new Date().toISOString(),
    status: 'PENDING',
    eyes,
    priority_severity: null,
  }
  scans.push(scan)
  return scan
}

/** Runs the (simulated) AI analysis for a scan created via `createUploadedScan` and stores the result. */
export function finishAnalysis(scanId: string): AIResult | null {
  const scan = scans.find((s) => s.id === scanId)
  if (!scan) return null

  const eyes: AIResult['eyes'] = {}
  let worst: SeverityScore = 0
  for (const eye of scan.eyes) {
    const severity = randomSeverity()
    if (severity > worst) worst = severity
    const seed = `${scan.id}-${eye}`
    eyes[eye] = {
      eye,
      severity,
      confidence: Math.round((0.71 + (severity / 4) * 0.24 + Math.random() * 0.02) * 100) / 100,
      gradcam_url: `procedural:${seed}:gradcam`,
      fundus_url: `procedural:${seed}:fundus`,
      lesions: makeLesions(seed, eye, severity),
      ai_findings: AI_FINDINGS[severity],
    }
  }

  const result: AIResult = {
    id: `air-${scan.id}`,
    scan_id: scan.id,
    ai_version: 'retinex-cnn v3.2.1 (EfficientNet-B4)',
    processed_at: new Date().toISOString(),
    eyes,
  }
  aiResults.push(result)
  scan.status = 'REVIEWED'
  scan.priority_severity = worst
  return result
}

export const FINAL_DIAGNOSIS_OPTIONS = [
  'No DR, both eyes',
  'Mild NPDR',
  'Moderate NPDR',
  'Severe NPDR',
  'Proliferative DR',
  'Diabetic macular edema',
  'Ungradable — repeat imaging',
  'Other',
]

/** Signs off a scan — this is what marks it "screened" in the review queue. */
export function finalizeNote(input: {
  scan_id: string
  agrees_with_ai: boolean
  final_diagnosis: string
  notes: string
}): ClinicalNote {
  const note: ClinicalNote = {
    id: `note-${input.scan_id}`,
    scan_id: input.scan_id,
    doctor_id: currentUser.id,
    doctor_name: currentUser.name,
    agrees_with_ai: input.agrees_with_ai,
    final_diagnosis: input.final_diagnosis,
    notes: input.notes,
    timestamp: new Date().toISOString(),
  }
  clinicalNotes.push(note)
  return note
}
