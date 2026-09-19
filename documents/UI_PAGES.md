# Frontend UI Pages

No login — this is a single-workstation prototype, not a multi-user app.

## 1. Landing (`/`)
- Marketing intro to Retinex, with an "Open workstation" call to action into the dashboard.

## 2. Dashboard (`/dashboard`)
- **Upload Scan**: select a patient and OD/OS (Right Eye/Left Eye), submit for analysis — built directly into the dashboard, not a separate page.
- High-level clinic statistics (scans today, pending reviews, high-risk cases, avg turnaround).
- Weekly volume and severity-mix charts.
- Preview of the top of the review queue and a recent-activity feed.

## 3. Review Queue (`/queue`)
- Every patient in the clinic, with their most recent scan and status — sortable by severity, confidence, age, or name, filterable by status (including patients not yet screened).

## 4. Diagnostic Viewer (`/scans/:id`)
- **The Core Clinical View**.
- Synced triptych layout:
  - **Fundus pane**: procedural fundus photo with lesion overlay, zoom/pan.
  - **3D eye pane**: anatomical cutaway model with lesion pins.
  - **Findings pane**: AI severity grade, confidence score, and detected lesions — hovering a finding highlights it across all three panes.
- **Finalization bar**: final diagnosis, AI agreement toggle, clinical notes, "Sign & Finalize", and "Generate Report".
