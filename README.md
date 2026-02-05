# 🏥 Health Care System

A full-stack **healthcare management platform** with a React Native (Expo) mobile app and Laravel API. Patients track medications, lab reports, and health profiles; connect with doctors; and use AI assistants (MedGemma, Dr. Gemini, Grok) for prescriptions and medical chat. Doctors manage patients, appointments, prescriptions, and visits.

[![Repository](https://img.shields.io/badge/GitHub-Health--care--system-24292e?logo=github)](https://github.com/Mohammed123-najeh/Health-care-system)
[![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo)](https://expo.dev)
[![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel)](https://laravel.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📸 Screenshots & Media

Project screenshots and demo images live in **[`docs/screenshots/`](docs/screenshots/)**. Add your app screenshots, UI mockups, or flow diagrams there and reference them below.

| Section        | Description                    | Image placeholder     |
|----------------|--------------------------------|------------------------|
| **App Home**   | Patient/Doctor home screen     | `docs/screenshots/home.png` |
| **Lab Reports** | Upload & analysis view        | `docs/screenshots/reports.png` |
| **Medications** | Medication list & chat        | `docs/screenshots/medications.png` |
| **Doctor Chat** | Doctor–patient messaging      | `docs/screenshots/doctor-chat.png` |
| **AI Assistants** | Dr. MedGemma / Dr. Gemini   | `docs/screenshots/ai-assistant.png` |

*To add images: drop files into `docs/screenshots/` and update this table with the actual filenames. See [docs/screenshots/README.md](docs/screenshots/README.md) for naming and format tips.*

---

## ✨ Features

### For Patients
- **Lab report upload & AI analysis** — Upload PDFs/images; OpenAI Assistant extracts results; view summary, findings, and recommendations.
- **Report Q&A** — Chat about a specific report with MedGemma (Ollama).
- **Overall health report** — Combined view of all lab reports with MedGemma-generated summary and advice.
- **Prescription upload & analysis** — Photo prescription → Grok Vision → structured medications; chat with Grok about them.
- **Medication tracking** — Add meds, log doses, upcoming list, adherence; optional local reminders (Expo).
- **Dr. MedGemma / Dr. Gemini** — General medical chat (text + image), emergency detection, conversation reports, optional sharing.
- **Doctor visit (audio)** — Record visit → OpenAI transcription (diarization) → MedGemma analysis → summary, diagnosis, medications.
- **Connect to doctors** — Search, send request, accept/decline; doctor can access allowed patient data.
- **Appointments** — Book with connected doctors (in-person/video/phone); confirm, cancel, complete.
- **Doctor-created prescriptions** — View and manage prescriptions issued by your doctor.
- **Emergency** — Send health profile to hospital email; alert emergency contacts (Laravel Mail).
- **Nearby hospitals & pharmacies** — Google Places; list by distance; optional map/navigation.
- **Health profile** — Demographics, blood type, allergies, conditions, emergency contacts; used in emergency and AI context.
- **Notifications** — In-app list, read/unread, badges.
- **i18n** — English/Arabic and translation support for lab values.

### For Doctors
- **Doctor home & profile** — Dashboard, profile edit, availability.
- **Patient list & detail** — Connected patients; access to reports, medications, visits (permissions).
- **Appointments** — Set availability; view and manage appointments (confirm/cancel/complete).
- **Prescriptions** — Create prescriptions for connected patients; view and manage.
- **Messaging** — Real-time chat with patients (Laravel Reverb + Pusher-js; fallback polling).
- **Doctor visit** — View patient visit history and structured analysis.
- **MedGemma / AI tools** — Access to AI-assisted flows where applicable.
- **Notifications** — In-app doctor notifications.

### Platform
- **Auth** — Email/password, Laravel Sanctum, optional Google OAuth, OTP (phone verify, reset password).
- **Roles** — Patient (`user`) and Doctor; role-based screens and API.

---

## 🛠 Tech Stack

| Layer      | Technology |
|-----------|------------|
| **Mobile** | React Native 0.81, Expo 54, Expo Router, NativeWind (Tailwind), React Navigation |
| **Backend** | Laravel 12, PHP 8.2+, MySQL, Laravel Sanctum, Laravel Reverb, Laravel Mail |
| **AI / APIs** | OpenAI (Assistant, Speech), Grok (Vision + Chat), Google Gemini (Dr. Gemini), Ollama/MedGemma |
| **Storage** | AWS S3 (reports, prescriptions, audio, images) |
| **Real-time** | Laravel Reverb, Pusher-js (doctor–patient chat) |
| **Maps & places** | Google Places API (hospitals, pharmacies), React Native Maps |
| **Queue** | Redis or database queue (analysis jobs) |

---

## 📁 Repository Structure

```
Health_care_system/
├── Health_Tracker/           # Main application
│   ├── frontend/             # Expo / React Native app
│   │   ├── app/              # Screens, (tabs), (auth), (admin), components, contexts
│   │   ├── services/         # API, auth, medications, doctors, etc.
│   │   ├── i18n/             # Translations (en, ar)
│   │   └── backend/          # Laravel API
│   │       ├── app/          # Http/Controllers, Models, Services, Mail
│   │       ├── config/       # services, queue, etc.
│   │       ├── routes/       # api.php
│   │       └── database/     # migrations, seeders
│   └── README.md             # Health_Tracker-specific readme
├── docs/
│   └── screenshots/          # 📸 Project images (screenshots, mockups)
├── README.md                 # This file
└── .gitignore
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+
- **PHP** 8.2+
- **Composer**
- **MySQL**
- **Expo CLI** (or use `npx expo`)
- Optional: **Redis** (for queue), **Ollama** (MedGemma), **Google Cloud / Gemini API**, **Grok API**, **OpenAI API**, **AWS S3**

### 1. Clone
```bash
git clone https://github.com/Mohammed123-najeh/Health-care-system.git
cd Health-care-system
cd Health_Tracker
```

### 2. Frontend (Expo)
```bash
cd frontend
npm install
# Configure API base URL (e.g. in app/services/api.jsx or env)
npx expo start
```
Then run on iOS simulator, Android emulator, or Expo Go.

### 3. Backend (Laravel)
```bash
cd frontend/backend
composer install
cp .env.example .env
php artisan key:generate
# Set DB_DATABASE, DB_USERNAME, DB_PASSWORD, AWS_*, OPENAI_*, GEMINI_*, etc.
php artisan migrate
php artisan serve
```
For queue workers (lab report / prescription analysis):
```bash
php artisan queue:work
```
For Reverb (real-time chat):
```bash
php artisan reverb:start
```

### 4. Environment
- **Frontend:** Point API base URL to your Laravel `APP_URL` (e.g. `http://localhost:8000` or tunnel for device).
- **Backend:** See `Health_Tracker/frontend/backend/.env.example` for full list. Main variables:
  - `APP_URL`, `DB_*`, `QUEUE_CONNECTION` (redis/database)
  - `AWS_*` (S3 for reports, prescriptions, audio, images)
  - `OPENAI_API_KEY`, `OPENAI_ASSISTANT_ID` (lab analysis, transcription)
  - `GROK_API_KEY` (prescription vision + medication chat)
  - `GEMINI_API_KEY` or Vertex (Dr. Gemini)
  - `REVERB_*`, `PUSHER_*` (real-time chat)
  - `MAIL_*` (emergency emails), `GOOGLE_PLACES_API_KEY` (optional)

---

## 📖 Documentation

- [Health Tracker README](Health_Tracker/README.md) — Project structure and dev guidelines.
- [System Features Report](Health_Tracker/SYSTEM_FEATURES_REPORT.md) — Feature-by-feature flows and services.
- [Screenshots guide](docs/screenshots/README.md) — How to add and organize project images.

---

## 🤝 Contributing

1. Fork the repo.
2. Create a branch: `git checkout -b feature/your-feature`.
3. Commit with clear messages (e.g. `feat: add X`, `fix: Y`).
4. Push and open a Pull Request.

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 👤 Author

**Mohammed Najeh**  
GitHub: [@Mohammed123-najeh](https://github.com/Mohammed123-najeh)

---

*For questions or issues, open a [GitHub Issue](https://github.com/Mohammed123-najeh/Health-care-system/issues).*
