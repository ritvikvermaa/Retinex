<p align="center">
  <img src="RetinexLogo.png" alt="RetinEx logo" width="180" />
</p>

<h1 align="center">RetinEx</h1>

<p align="center">
  <b>AI-assisted diabetic retinopathy screening, from fundus photo to signed clinical report.</b>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React_19-TypeScript-3178c6" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-Express_5-339933" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose-47A248" />
  <img alt="PyTorch" src="https://img.shields.io/badge/PyTorch-EfficientNet_%2B_U--Net-EE4C2C" />
  <img alt="MATLAB" src="https://img.shields.io/badge/MATLAB-Image_Quality-0076A8" />
</p>

---

## Overview

RetinEx is an end-to-end screening system for **diabetic retinopathy (DR)**. A technician captures fundus photos of one or both eyes. RetinEx checks image quality and finds the optic disc and fovea (MATLAB), grades DR severity and segments lesions and vessels (PyTorch), and shows the results with Grad-CAM explanations. A doctor then reviews them, agrees with or overrides the AI grade, adds notes and a prescription, and the patient sees the outcome in their own portal, in English or Hindi.

### The four roles

| Role | What they do |
|---|---|
| **Technician** | Registers patients and uploads OD (right) / OS (left) fundus images for a visit |
| **Doctor** | Works through a severity-sorted review queue, inspects AI findings, agrees or overrides, writes notes, prescription and diet advice, and generates a PDF report |
| **Patient** | Signs in with a phone number to see scans, results and prescriptions (English / Hindi, with text-to-speech) |
| **Admin** | Overview, staff, insights and activity dashboards *(currently backed by demo data, see [Status](#project-status--limitations))* |

---

## Architecture

```
 ┌──────────────────────┐        ┌──────────────────────────────┐
 │  React 19 + Vite app │  JWT   │  Node.js / Express backend   │
 │  (app/)              │ ─────▶ │  (backend/)                  │
 │  Role-based portals  │ ◀───── │  Auth · Patients · Visits    │
 └──────────────────────┘  JSON  │  Assets · Evaluations        │
                                 └──────┬───────────┬───────────┘
                                        │           │
                         matlab -batch  │           │  python (child process)
                                        ▼           ▼
                     ┌────────────────────┐   ┌─────────────────────────────┐
                     │ MATLAB (MATLAB/)   │   │ PyTorch pipeline            │
                     │ • Quality check    │──▶│ (RetinEx-Model/)            │
                     │   blur / light /   │   │ • EfficientNet-B0 DR grade  │
                     │   FOV coverage     │   │ • Grad-CAM heatmap          │
                     │ • Enhancement      │   │ • U-Net lesion seg (4 ch)   │
                     │ • Optic disc/fovea │   │ • U-Net vessel seg          │
                     └────────────────────┘   └─────────────────────────────┘
                                        │
                                        ▼
                                ┌──────────────┐
                                │   MongoDB    │
                                └──────────────┘
```

**Visit pipeline.** For every eye in a visit, the backend runs these steps one eye at a time (not in parallel):

1. **MATLAB quality gate** (`runRetinExJSON.m`) returns `{quality, reject_reason, image_path, optic_disc, fovea}`. Ungradable images are rejected with a reason.
2. **AI inference** (`run_inference_pipeline.py`) runs on the enhanced image and returns the DR grade (0–4), the referable-DR probability, a Grad-CAM overlay, 4 lesion masks and a vessel mask.
3. The results are saved as one `Visit` document with independent `od` / `os` sub-results. That makes 7 PNG assets per eye, served through the API.

---

## Repository structure

```
Retinex/
├── app/                 React 19 + TypeScript + Vite + Tailwind frontend
│   └── src/
│       ├── pages/       landing, auth/, technician/, doctor/, patient/, admin/
│       ├── components/  layout, landing sections, UI primitives
│       ├── api/         realApi.ts: typed client for the backend
│       └── lib/         auth, i18n (EN/HI), PDF report, speech, retina map…
├── backend/             Express 5 + Mongoose API
│   ├── index.js         routes + MATLAB/Python orchestration
│   ├── models/          User, Patient, Visit, Result
│   ├── middleware/      JWT auth + role gates, multer uploads
│   ├── routes/auth.js   staff login, patient phone login, profile, password
│   └── seedUser.js      seeds demo staff + a demo patient
├── MATLAB/
│   ├── code/            quality metrics, enhancement, optic disc/fovea localization
│   └── mock/            mock MATLAB result for development without MATLAB
├── RetinEx-Model/
│   ├── src/             training, evaluation, Grad-CAM, calibration, inference
│   └── runs/            trained checkpoints (classifier, lesion U-Net, vessel U-Net)
└── documents/           PRD, API routes, DB schema, design system, user flows, roadmap
```

---

## Model performance

Evaluated on the official **IDRiD** test set.

| Task | Model | Result |
|---|---|---|
| Referable DR (grade ≥ 2) | EfficientNet-B0 | **AUC 0.920**, sensitivity 85.9%, specificity 82.1% |
| Vessel segmentation | U-Net | Dice **0.74** |
| Lesion segmentation | U-Net (4 channels) | Mean Dice 0.30. Hard exudates 0.52; microaneurysms, haemorrhages and soft exudates are flagged `dice_unreliable` in the UI |

> The referable-DR model is still **below the 90% sensitivity / 85% specificity clinical target**. These numbers are returned with every prediction (`known_performance`) and shown in the UI. Confidence calibration is currently a no-op (`temperature = 1.0`) until it is refit for the retrained checkpoint.

---

## Getting started

### Prerequisites

- **Node.js** 20+ and npm
- **MongoDB** (local or Atlas)
- **Python** 3.10+ (a CUDA GPU is optional)
- **MATLAB** with the Image Processing Toolbox. This is optional: set `USE_MOCK_MATLAB=true` to run without it.

### 1. Python AI pipeline

```bash
cd RetinEx-Model
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt     # or requirements.lock.txt for pinned versions
```

The trained checkpoints are already in `RetinEx-Model/runs/`.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env               # then edit the values
node seedUser.js                   # seeds initial accounts (safe to re-run)
node index.js                      # http://localhost:3000  (health: GET /health)
```

Key `.env` settings:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random secret for signing tokens |
| `SEED_PASSWORD` | Initial password for staff accounts created by `seedUser.js` (min. 12 characters) |
| `SEED_PATIENT_PHONE` | Optional 10-digit phone number for a demo patient account |
| `FRONTEND_ORIGIN` | Allowed CORS origin for the deployed frontend |
| `AI_PYTHON`, `AI_SCRIPT`, `AI_PROJECT_DIR`, `AI_CHECKPOINTS_DIR`, `AI_OUTPUT_DIR` | Paths to the Python venv, inference script, checkpoints and output folder |
| `MATLAB_CODE_DIR` | Folder that contains `runRetinExJSON.m` |
| `USE_MOCK_MATLAB` | `true` returns a fixed quality-check result instead of calling MATLAB |

### 3. Frontend

```bash
cd app
npm install
cp .env.example .env               # VITE_API_BASE=http://localhost:3000
npm run dev                        # http://localhost:5173
```

---

## API at a glance

All routes except login and `/health` need `Authorization: Bearer <token>`.

| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | public | Staff login, returns a JWT |
| `POST` | `/api/auth/patient/login` | public | Patient login by 10-digit phone number |
| `PATCH` | `/api/auth/me` · `POST /api/auth/change-password` | staff | Update profile / password |
| `POST` | `/api/patients` | technician, doctor, admin | Register a patient |
| `GET` | `/api/patients` · `/api/patients/me` | staff · patient | List patients / the signed-in patient's own record |
| `GET` | `/api/doctors` | staff | List doctors |
| `POST` | `/api/visits` | technician, doctor, admin | Upload `image_od` and/or `image_os` and run the full pipeline |
| `GET` | `/api/visits` · `/api/visits/:visitId` | authenticated | Review queue (with `worst_grade`) / visit detail |
| `PATCH` | `/api/visits/:visitId/evaluation` | doctor, admin | Agree/override the AI grade, notes, prescription, diet |
| `GET` | `/api/visits/:visitId/assets/:eye/:assetType` | authenticated | PNG assets: `gradcam_heatmap`, `gradcam_overlay`, `microaneurysms`, `haemorrhages`, `hard_exudates`, `soft_exudates`, `vessels` |
| `GET` | `/health` | public | Health check |

The legacy single-image routes (`POST /api/images`, `GET /api/results/:imageId`) still work but the frontend no longer uses them. See [`documents/API_ROUTES.md`](documents/API_ROUTES.md) for details.

---

## Training & evaluation

Scripts in `RetinEx-Model/src/`:

| Script | Purpose |
|---|---|
| `train_classifier_final.py` / `train_classifier_kfold.py` | Train the EfficientNet-B0 DR grader (final / k-fold) |
| `train_lesion_seg.py` · `train_vessel_seg.py` | Train the lesion and vessel U-Nets |
| `evaluate.py` · `evaluate_ensemble.py` | Test-set evaluation |
| `calibration.py` | Temperature scaling |
| `gradcam*.py` | Grad-CAM generation and lesion-overlap evaluation |
| `run_inference_pipeline.py` | Single-image inference used by the backend |

```bash
python src/run_inference_pipeline.py --image path/to/fundus.jpg \
    --checkpoints-dir runs/ --out-dir runs/inference
```

Datasets (e.g. IDRiD) are not included in this repo. Download them separately.

---

## Project status & limitations

- **Research prototype, not a medical device.** RetinEx is not clinically validated and must not be used for diagnosis.
- The MATLAB quality thresholds (`makeQualityDecision.m`) are development values, not clinically validated ones.
- The admin dashboards use hard-coded demo data (`app/src/pages/admin/adminMockData.ts`) until admin endpoints exist.
- Eyes in a visit are processed one after another because concurrent MATLAB sessions haven't been tested.

## Documentation

More detail is in [`documents/`](documents/): [PRD](documents/PRD.md), [features](documents/FEATURES.md), [user flow](documents/USER_FLOW.md), [database schema](documents/DATABASE_SCHEMA.md), [API routes](documents/API_ROUTES.md) and [roadmap](documents/ROADMAP.md).
