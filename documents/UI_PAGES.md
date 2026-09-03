# Frontend UI Pages

## 1. Authentication Pages
- **Login (`/login`)**: Email/Password input with MFA prompt.
- **Password Reset (`/forgot-password`)**: Standard recovery flow.

## 2. Dashboard (`/`)
- High-level clinic statistics (Total scans today, pending reviews, high-priority cases).
- Quick access buttons for "New Patient" and "Upload Scan".
- List of recent activity.

## 3. Patient Management (`/patients`)
- **Patient Directory**: Data table listing all patients with a search bar and filters.
- **Patient Profile (`/patients/:id`)**: Shows demographic data, medical history, and a timeline of all past retinal scans.

## 4. Scan Workflow
- **Upload Portal (`/upload`)**: Drag-and-drop zone to select a patient and upload OD/OS (Right Eye/Left Eye) images.
- **Review Queue (`/queue`)**: A specialized list view for doctors, sorted by AI severity score, showing scans waiting for human sign-off.

## 5. Diagnostic Viewer (`/scans/:id`)
- **The Core Clinical View**.
- Split screen layout:
  - **Left pane**: Original fundus image with zoom/pan capabilities.
  - **Right pane**: AI results, displaying the severity grade, confidence score, and a toggleable Grad-CAM heatmap overlay.
  - **Bottom pane**: Text area for the doctor's final diagnosis, clinical notes, and the "Generate Report" button.

## 6. Settings (`/settings`)
- User profile management.
- Clinic configuration (logo upload for reports).
- User management (Admins only) to add/remove clinic staff.
