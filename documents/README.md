# AI-Assisted Diabetic Retinopathy Screening System

## Overview
This project aims to build an end-to-end, cloud-based application that assists ophthalmologists and general practitioners in diagnosing Diabetic Retinopathy (DR) using artificial intelligence. By uploading retinal fundus images, the system uses deep learning to output a risk score and highlight potential lesions, significantly speeding up the screening process.

## Architecture
- **Frontend**: A modern web application (React/Next.js) for clinical staff to upload images and view reports.
- **Backend**: Node.js/Express (or Python FastAPI) server to handle secure API requests, authentication, and database operations.
- **AI Inference Service**: A specialized Python microservice running a Convolutional Neural Network (e.g., ResNet-50 or EfficientNet) trained on DR fundus image datasets.
- **Database**: PostgreSQL for relational data (users, patients, scans) and object storage (e.g., AWS S3) for the retinal images.

## Setup Instructions
1. Clone the repository.
2. Ensure you have Node.js, Python 3.9+, and PostgreSQL installed.
3. Install frontend and backend dependencies using `npm install`.
4. Configure the `.env` file with your database and API keys.
5. Run the application using `npm run dev` and start the AI service using `python app.py`.
