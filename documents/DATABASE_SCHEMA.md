# Database Schema

## Users Table
Stores information for doctors and clinic staff.
- `id` (UUID, Primary Key)
- `email` (String, Unique)
- `password_hash` (String)
- `role` (Enum: DOCTOR, ADMIN, TECHNICIAN)
- `created_at` (Timestamp)

## Patients Table
Stores patient demographic and medical history.
- `id` (UUID, Primary Key)
- `mrn` (String, Medical Record Number, Unique)
- `first_name` (String)
- `last_name` (String)
- `date_of_birth` (Date)
- `diabetic_since` (Date)
- `created_at` (Timestamp)

## Scans Table
Stores metadata for uploaded retinal images.
- `id` (UUID, Primary Key)
- `patient_id` (UUID, Foreign Key)
- `uploaded_by` (UUID, Foreign Key -> Users)
- `image_url_left_eye` (String)
- `image_url_right_eye` (String)
- `upload_timestamp` (Timestamp)
- `status` (Enum: PENDING, ANALYZING, REVIEWED)

## AI_Results Table
Stores the output from the inference engine.
- `id` (UUID, Primary Key)
- `scan_id` (UUID, Foreign Key)
- `severity_score_left` (Int: 0-4)
- `severity_score_right` (Int: 0-4)
- `confidence_left` (Float)
- `confidence_right` (Float)
- `gradcam_url_left` (String)
- `gradcam_url_right` (String)
- `ai_version` (String)

## Clinical_Notes Table
Stores the final diagnostic decision made by the doctor.
- `id` (UUID, Primary Key)
- `scan_id` (UUID, Foreign Key)
- `doctor_id` (UUID, Foreign Key -> Users)
- `agrees_with_ai` (Boolean)
- `final_diagnosis` (String)
- `notes` (Text)
- `timestamp` (Timestamp)
