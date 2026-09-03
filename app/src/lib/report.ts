/**
 * Client-side report + export helpers. `generateReport` opens a print-ready
 * window (the browser's "Save as PDF" produces the exportable PDF from
 * `POST /api/reports/generate` in a real build). `downloadCSV` writes a real
 * file, matching GeoStrata's "Report (CSV)" affordance.
 */
import type { AIResult, ClinicalNote, Patient, Scan } from '../types'
import { LESION_META, SEVERITY_LABEL } from '../types'
import { age, EYE_LABEL, formatDateTime, pct, yearsSince } from './format'

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadCSV(rows: Record<string, string | number>[], filename: string) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escape = (v: string | number) => {
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n')
  downloadBlob(csv, filename, 'text/csv')
}

export function generateReport(args: {
  scan: Scan
  patient: Patient
  result: AIResult | null
  note: ClinicalNote | null
}) {
  const { scan, patient, result, note } = args
  const eyeBlocks = (result ? Object.values(result.eyes) : [])
    .filter(Boolean)
    .map((e) => {
      const r = e!
      const lesionCounts = r.lesions.reduce<Record<string, number>>((acc, l) => {
        acc[l.type] = (acc[l.type] ?? 0) + 1
        return acc
      }, {})
      const lesionList = Object.entries(lesionCounts)
        .map(([t, n]) => `${n}× ${LESION_META[t as keyof typeof LESION_META].label}`)
        .join(', ') || 'none detected'
      return `
        <section class="eye">
          <h3>${EYE_LABEL[r.eye]}</h3>
          <table>
            <tr><th>AI severity</th><td><strong>${SEVERITY_LABEL[r.severity]}</strong> (grade ${r.severity})</td></tr>
            <tr><th>Model confidence</th><td>${pct(r.confidence)}</td></tr>
            <tr><th>Lesions</th><td>${lesionList}</td></tr>
          </table>
          <ul>${r.ai_findings.map((f) => `<li>${f}</li>`).join('')}</ul>
        </section>`
    })
    .join('')

  const html = `<!doctype html><html><head><meta charset="utf-8" />
  <title>Retinex Report — ${patient.last_name}, ${patient.first_name} — ${scan.id}</title>
  <style>
    *{box-sizing:border-box}
    body{font:13px/1.55 Inter,system-ui,sans-serif;color:#0f172a;max-width:760px;margin:32px auto;padding:0 24px}
    header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0F3D6E;padding-bottom:12px}
    .brand{font-size:20px;font-weight:700;color:#0F3D6E;letter-spacing:-.02em}
    h2{font-size:15px;margin:24px 0 8px;color:#0F3D6E}
    h3{font-size:13px;margin:0 0 6px}
    table{border-collapse:collapse;width:100%;margin:4px 0 8px}
    th,td{text-align:left;padding:4px 8px;border:1px solid #e2e8f0;vertical-align:top}
    th{width:150px;background:#f8f9fa;font-weight:600}
    .eye{border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;margin:10px 0;background:#fcfcfd}
    ul{margin:6px 0 0 18px;padding:0}
    .muted{color:#64748b}
    .final{border:1px solid #0F3D6E;border-radius:8px;padding:12px 14px;background:#f4f8fc}
    footer{margin-top:32px;border-top:1px solid #e2e8f0;padding-top:10px;font-size:11px;color:#64748b}
    @media print{body{margin:0}}
  </style></head><body>
  <header>
    <div>
      <div class="brand">Retinex</div>
      <div class="muted">AI-Assisted Diabetic Retinopathy Screening</div>
    </div>
    <div class="muted" style="text-align:right">
      Scan ${scan.id}<br/>Generated ${formatDateTime(new Date().toISOString())}
    </div>
  </header>

  <h2>Patient</h2>
  <table>
    <tr><th>Name</th><td>${patient.last_name}, ${patient.first_name}</td></tr>
    <tr><th>MRN</th><td>${patient.mrn}</td></tr>
    <tr><th>Age / Sex</th><td>${age(patient.date_of_birth)} · ${patient.sex}</td></tr>
    <tr><th>Diabetic since</th><td>${new Date(patient.diabetic_since).getFullYear()} (${yearsSince(patient.diabetic_since)} yrs)</td></tr>
    <tr><th>Imaged</th><td>${formatDateTime(scan.upload_timestamp)} · uploaded by ${scan.uploaded_by_name}</td></tr>
  </table>

  <h2>AI analysis</h2>
  <p class="muted">${result?.ai_version ?? 'n/a'}</p>
  ${eyeBlocks || '<p class="muted">No AI result available.</p>'}

  <h2>Clinician determination</h2>
  ${
    note
      ? `<div class="final">
          <strong>${note.final_diagnosis}</strong>
          <span class="muted"> — ${note.agrees_with_ai ? 'Agrees with AI' : 'Overrides AI'}</span>
          <p>${note.notes || '<span class="muted">No additional notes.</span>'}</p>
          <p class="muted">Signed by ${note.doctor_name} · ${formatDateTime(note.timestamp)}</p>
        </div>`
      : '<p class="muted">Awaiting clinician sign-off.</p>'
  }

  <footer>
    This report was produced by an AI-assisted screening tool and is intended to support, not replace,
    clinical judgement. Grad-CAM localization is advisory. Not for use as a sole basis for diagnosis.
  </footer>
  <script>window.onload=()=>window.print()</script>
  </body></html>`

  const w = window.open('', '_blank', 'width=820,height=1000')
  if (w) {
    w.document.write(html)
    w.document.close()
  }
}
