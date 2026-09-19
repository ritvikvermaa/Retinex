# REST API Routes

No authentication — this is a single-workstation prototype, not a multi-user app.

## Patients & Queue
- `GET /api/scans/queue`: Every patient, with their most recent scan (if any) and status, sorted by AI-determined priority.

## Scans & Inference
- `POST /api/scans/upload`: Multipart form upload for retinal images. Returns a scan ID.
- `POST /api/scans/:id/analyze`: Triggers the AI inference pipeline on a specific scan.
- `GET /api/scans/:id/result`: Poll or retrieve the AI prediction, severity score, and Grad-CAM image URL.
- `GET /api/scans/:id`: Retrieve full scan detail (patient, scan, AI result, clinical note) for the Diagnostic Viewer.

## Clinical Notes
- `POST /api/notes`: Doctor's final diagnosis, AI-agreement flag, and clinical notes — the "Sign & Finalize" action.

## Dashboard
- `GET /api/dashboard/stats`: Clinic-wide KPIs (pending reviews, scans today, high-risk cases, avg turnaround).
- `GET /api/dashboard/activity`: Recent activity feed.

## Reports
- Report generation is client-side only (opens a print-ready window; "Save as PDF" produces the export) — no report-generation endpoint.
