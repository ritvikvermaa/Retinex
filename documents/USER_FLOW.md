# Primary User Flow

## 1. Dashboard Entry
- **Action**: User opens the web app and clicks "Open workstation" from the landing page.
- **Result**: Lands on the Dashboard, showing pending reviews and clinic statistics. No login required — a single shared workstation.

## 2. Uploading a New Scan
- **Action**: On the Dashboard, the user selects a patient from the dropdown and picks which eye(s) — Right Eye (OD) and/or Left Eye (OS) — directly in the upload card (no separate page).
- **System**: Pre-validates image format and size.
- **Action**: User clicks "Upload & analyze".

## 3. AI Processing (Background)
- **System**: Images are sent to the AI microservice.
- **System**: Model preprocesses images, runs inference, and generates severity scores and Grad-CAM heatmaps.
- **System**: Results are saved to the database. Scan status updates from PENDING to ANALYZED.

## 4. Clinical Review
- **Action**: Doctor navigates to the "Review Queue".
- **System**: Displays list of analyzed scans, sorted by highest severity first.
- **Action**: Doctor selects a high-severity case.
- **System**: Opens the Diagnostic Viewer.
- **Action**: Doctor toggles the heatmap, reviews the AI confidence score, and examines the original image.
- **Action**: Doctor types final diagnosis in the notes field and selects "Agree with AI" or "Override".
- **Action**: Doctor clicks "Sign & Finalize".

## 5. Report Generation
- **System**: Generates a PDF combining patient info, images, AI results, and the doctor's final notes.
- **Action**: Doctor clicks "Download Report" to print or attach to the clinic's local EHR (Electronic Health Record) system.
