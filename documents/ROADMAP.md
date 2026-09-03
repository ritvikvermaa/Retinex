# Project Roadmap

## Phase 1: MVP & Core AI Model (Months 1-3)
- Collect and sanitize a dataset of 50,000+ labeled retinal fundus images (e.g., Kaggle APTOS 2019 dataset).
- Train, validate, and test the CNN model. Goal: >90% sensitivity and >85% specificity.
- Develop the core REST APIs for image upload and inference.
- Build a basic React dashboard for single-image uploads and result viewing.

## Phase 2: Clinical Workflow Integration (Months 4-6)
- Implement Patient Management and longitudinal tracking in the database.
- Develop the RBAC (Role-Based Access Control) authentication system.
- Build the report generation module (PDF export).
- Pilot testing with 2-3 partner clinics to gather UX feedback on the workflow.

## Phase 3: Explainability and Performance (Months 7-9)
- Integrate Grad-CAM/Saliency maps to visually explain AI decisions to doctors.
- Optimize the inference engine using TensorRT for faster cloud processing.
- Add DICOM file format support and basic PACS integration capability.

## Phase 4: Compliance & Scale (Months 10-12)
- Undergo third-party HIPAA and GDPR compliance audits.
- Begin the FDA Software as a Medical Device (SaMD) 510(k) clearance application process.
- Implement multi-tenant architecture for scaling to enterprise hospital networks.
