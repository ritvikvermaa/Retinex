# Primary User Flow

## 1. Login & Dashboard Entry
- **Action**: Doctor navigates to the web portal and enters credentials.
- **System**: Validates credentials.
- **Result**: Doctor is redirected to the main Dashboard showing pending reviews and statistics.

## 2. Uploading a New Scan
- **Action**: Technician or Doctor clicks "Upload Scan".
- **System**: Opens upload modal/page.
- **Action**: User selects a patient from the dropdown (or creates a new one). User drags and drops images for the Right Eye (OD) and Left Eye (OS).
- **System**: Pre-validates image format and size.
- **Action**: User clicks "Submit for Analysis".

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
