# Core Features

## 1. Image Upload & Processing Pipeline
- Drag-and-drop interface for high-resolution DICOM, JPEG, and PNG retinal images.
- Auto-validation of image quality (detecting blurriness, under-exposure, or off-center alignment).
- Automatic cropping and CLAHE (Contrast Limited Adaptive Histogram Equalization) preprocessing.

## 2. AI Diagnostic Engine
- **Severity Classification**: Categorizes images into 5 standard grades of Diabetic Retinopathy.
- **Explainable AI (XAI)**: Highlights areas of concern (microaneurysms, hemorrhages, hard exudates) using saliency maps and bounding boxes.
- **Confidence Scoring**: Outputs a percentage representing the model's confidence in its prediction to help doctors prioritize borderline cases.

## 3. Clinical Workflow & Triage
- **Priority Queue**: Automatically moves high-risk patient scans to the top of the ophthalmologist's review queue.
- **Human-in-the-Loop Review**: Doctors can agree, disagree, or modify the AI's findings, which feeds back into a secure database for future model fine-tuning.

## 4. Patient Review Queue
- Single view of every patient, showing their most recent scan and status.
- Filter by status (queued, analyzing, ready for review, not yet screened) and sort by severity, confidence, age, or name.
