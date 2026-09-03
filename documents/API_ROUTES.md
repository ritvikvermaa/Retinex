# REST API Routes

## Authentication
- `POST /api/auth/login`: Authenticate staff/doctor and return JWT.
- `POST /api/auth/logout`: Invalidate current session.
- `POST /api/auth/refresh`: Refresh JWT token.

## Patients
- `GET /api/patients`: List all patients (paginated, supports filtering).
- `POST /api/patients`: Register a new patient in the clinic.
- `GET /api/patients/:id`: Retrieve details of a specific patient, including scan history.
- `PUT /api/patients/:id`: Update patient information.

## Scans & Inference
- `POST /api/scans/upload`: Multipart form upload for retinal images. Returns a scan ID.
- `POST /api/scans/:id/analyze`: Triggers the AI inference pipeline on a specific scan.
- `GET /api/scans/:id/result`: Poll or retrieve the AI prediction, severity score, and Grad-CAM image URL.
- `GET /api/scans/queue`: Retrieve list of scans pending review, sorted by AI-determined priority.

## Reports
- `POST /api/reports/generate`: Generates a PDF summary for a specific scan and analysis result.
- `GET /api/reports/:id/download`: Download the generated PDF.
