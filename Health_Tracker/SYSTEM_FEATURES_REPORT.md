# Health Tracker – System Features Report

A high-level overview of all features, the services used, and how each is implemented (no deep code details).

---

## 1. Lab Report Analysis

**Services:** AWS S3, OpenAI Assistant API, Redis/Database Queue (Laravel)

**Flow:**
1. User uploads a lab report (PDF or image) from the app.
2. Backend stores the file in **AWS S3** and creates a `LabReport` record with status `pending`.
3. User (or auto-flow) triggers **analyze**. Backend dispatches **`AnalyzeLabReportJob`** to a queue (Redis or database).
4. Queue worker runs the job: backend downloads the file from S3, uploads it to **OpenAI**, and uses the **OpenAI Assistant API** (configured Assistant ID) to analyze the document.
5. OpenAI returns structured JSON (summary, key findings, extracted labs, recommendations, etc.). Backend saves this into the report and sets status to `completed`.
6. Frontend **polls** report status every few seconds when status is `analyzing`; when `completed`, it fetches the report and shows results. No manual refresh needed.

**Summary:** Upload → S3 → Queue → OpenAI Assistant API → Store analysis → Poll until done → Display.

---

## 2. Report Chat (Q&A on a Lab Report)

**Services:** MedGemma (via Ollama)

**Flow:**
1. User has an analyzed lab report (OpenAI result already stored).
2. User asks a question about the report (e.g. “What does this value mean?”) from the report detail screen.
3. Backend builds a **context string** from the report (summary, key findings, extracted labs, optional specific lab value).
4. **AiDoctorController** calls **Ollama** with the **MedGemma** model (`medgemma-4b-it`). The prompt includes the report context + user question.
5. MedGemma’s reply is returned as the “answer” and shown in the app (e.g. ReportChatBot).

**Summary:** Report context + user question → Ollama/MedGemma → Answer displayed.

---

## 3. Overall Health Report (All Lab Reports)

**Services:** MedGemma (via Ollama)

**Flow:**
1. User requests an “overall health” report from all their completed lab reports.
2. Backend loads all completed reports for the user, builds a **combined context** (summaries, findings, labs, etc.).
3. A **MedGemma** prompt (via Ollama) asks for a structured JSON: overall health status, score, areas to care about, recommendations, foods to avoid/eat, next steps, etc.
4. Backend parses the JSON and returns it to the app. The **overall-health-report** screen displays it.

**Summary:** All completed reports → Single context → Ollama/MedGemma → Structured overall health JSON → Display.

---

## 4. Prescription Upload & Analysis

**Services:** AWS S3, Grok Vision API (x.ai), Redis/Database Queue

**Flow:**
1. User uploads a prescription image (or photo of medication/packaging).
2. Backend stores the file in **S3**, then dispatches **`AnalyzePrescriptionJob`** to the queue.
3. Queue worker downloads the image from S3, encodes it (e.g. base64), and sends it to **Grok Vision** (`grok-2-vision-1212`).
4. Grok returns structured data (medications, dosages, instructions, etc.). Backend stores this in **`MedicationAnalysis`** and links it to the user.
5. User sees analysis in **medication history** / **analysis history**. Frontend can poll or refresh to show when processing is done.

**Summary:** Upload image → S3 → Queue → Grok Vision → Store analysis → Show in app.

---

## 5. Medication Chat (Q&A on Prescription Analysis)

**Services:** Grok Chat API (x.ai)

**Flow:**
1. User has at least one prescription analysis (Grok result stored).
2. User asks a question in the medication chat (e.g. “Can I take this with food?”). The request includes **analysis context** (relevant medications, etc.).
3. Backend calls **Grok** chat model (`grok-3-mini`) with the question + context.
4. Grok’s reply is returned and shown in the chat UI.

**Summary:** Analysis context + user question → Grok Chat → Answer displayed.

---

## 6. MedGemma AI Assistant (General Medical Chat)

**Services:** Ollama (MedGemma text + optional vision model), AWS S3 (if image uploaded)

**Flow:**
1. User opens **Dr. MedGemma** / **AI Doctor** and starts a session. Optionally, **audience** = `patient` or `clinician`; **patient_context** can be provided (e.g. by a doctor).
2. **Start session:** backend returns a greeting and suggested actions (no AI call).
3. **Chat:** User sends messages (and optionally an image). If there’s an image, it’s uploaded to S3, then either sent as base64 to Ollama or used in a **hybrid pipeline** (vision model for image + MedGemma for text).
4. **AiDoctorController** calls **Ollama** (MedGemma for text; e.g. `minicpm-v` for vision if used). Conversation history + optional image + optional patient context are in the prompt.
5. Response can include **`is_emergency`**. If true, the app adds urgent warnings (e.g. call 911).
6. User can **generate a report** from the conversation; that report is stored and listed under **conversation reports**. **Conversation sessions** can be saved, listed, archived, and **shared** (e.g. to another user via social/share).

**Summary:** Start → Chat (text ± image) → Ollama/MedGemma (± vision) → Reply ± emergency flag → Optional report + share.

---

## 7. Doctor Visit (Audio → Transcript → Analysis)

**Services:** AWS S3, OpenAI Speech API, MedGemma (Ollama)

**Flow:**
1. User records or uploads an **audio** of a doctor visit. Backend stores it in **S3** and creates a **DoctorVisit** with status `recording`.
2. User triggers **transcribe**. Backend calls **OpenAI** `gpt-4o-transcribe` (or similar) with **diarization** to get “who said what.” Transcript and segments are saved; status → `transcribed`.
3. User triggers **analyze**. Backend builds a prompt with the transcript and sends it to **Ollama/MedGemma**.
4. MedGemma returns structured JSON: summary, diagnosis, treatment, medications mentioned, important points. Backend stores this on the visit and sets status → `analyzed`.
5. **Visit history** and **visit detail** screens show transcript and structured analysis.

**Summary:** Audio → S3 → OpenAI transcribe (diarization) → MedGemma analyze → Structured visit summary.

---

## 8. Dr. Gemini (Alternative AI Medical Chat)

**Services:** Google Gemini API (Vertex AI or Gemini API key), AWS S3 (images)

**Flow:**
1. **MedicalChatController** (Gemini-based) offers a **Dr. Gemini** flow: medical interview style chat, optional image upload.
2. User message (and optional image) is sent to the backend. Image, if present, is stored in S3 and a URL or base64 is passed to **GeminiService**.
3. **GeminiService** calls **Gemini** (e.g. `gemini-1.5-flash`) with a medical assistant system prompt, conversation history, and optional image. It can use **Vertex AI** (service account) or **Gemini API key**.
4. Response includes `doctor_reply`, `suggested_actions`, `is_emergency`, etc. Same emergency handling as MedGemma flow.
5. **Note:** The main **medical-chat** API routes currently use **AiDoctorController** (Ollama/MedGemma). Dr. Gemini exists as an alternative implementation (e.g. for different clients or config).

**Summary:** Chat ± image → Gemini (Vertex/API key) → Reply ± emergency → Display.

---

## 9. Connect to Doctors & Doctor–Patient Connection

**Services:** Laravel (DB), optional Reverb/WebSockets for real-time chat

**Flow:**
1. **Search:** Patients search doctors by name, specialty, etc. **DoctorController** queries **User**s with role `doctor` and **DoctorProfile** (e.g. clinic, specialty).
2. **Request:** Patient sends a **connection request** to a doctor. **DoctorConnectionController** creates a **DoctorPatientRelationship** (e.g. `pending`).
3. **Accept/Decline:** Doctor accepts or declines. On accept, status → `active`; permissions (e.g. lab reports, medications, visits) can be updated.
4. **Connected doctors/patients:** Both sides can list active connections. Doctor can **access patient data** (reports, medications, visits, etc.) via **DoctorPatientDataController**, protected by **doctor–patient connection** middleware.

**Summary:** Search doctors → Send request → Accept/decline → Active connection → Doctor can access allowed patient data.

---

## 10. Doctor–Patient Messaging (Chat)

**Services:** Laravel (DB), Laravel Reverb (WebSockets), Pusher-js (client)

**Flow:**
1. Messages are stored in DB. **DoctorMessageController** handles send, list conversation, mark read, typing, attachments.
2. When a message is sent, backend **broadcasts** **`MessageSent`** on a private **`chat.{conversationId}`** channel. **Typing** updates broadcast **`TypingStatus`**.
3. App uses **Pusher-js** against **Reverb** (Pusher-compatible). It subscribes to the conversation channel to receive **new messages** and **typing** in real time.
4. If Reverb/WebSockets are unavailable, the app **falls back to polling** (e.g. periodic fetch) for new messages and typing.

**Summary:** Send message → Store in DB → Broadcast via Reverb → App receives over WebSocket (or polls).

---

## 11. Appointments

**Services:** Laravel (DB)

**Flow:**
1. **Doctor availability:** Doctor sets available slots via **AppointmentController** (e.g. `setAvailability`). Stored and used for conflict checks.
2. **Book:** Patient picks a doctor (from connections), date, time, duration, type (in-person/video/phone), reason. Backend checks **connection** and **conflicts** with existing appointments.
3. **Lifecycle:** Appointments can be `pending` → `confirmed` / `cancelled` / `completed`. Endpoints: create, confirm, cancel, complete, list, upcoming, get by id.
4. **Availability:** **`getDoctorAvailability`** returns free/busy slots for a doctor so the UI can offer valid times.

**Summary:** Doctor sets availability → Patient books (with conflict check) → Confirm/cancel/complete → List & upcoming.

---

## 12. Prescriptions (Doctor-Created)

**Services:** Laravel (DB)

**Flow:**
1. Doctor creates a **prescription** for a **connected patient** via **PrescriptionController** (medications, dosage, frequency, duration, instructions, etc.).
2. Backend checks **active doctor–patient connection**, then creates **Prescription** and links it to doctor and patient.
3. Patient sees prescriptions in **patient-prescriptions**; doctor sees them in **doctor-prescriptions** and **doctor-patient** flows. Refill and status updates are supported.

**Summary:** Doctor creates prescription for connected patient → Stored in DB → Both sides can view and manage.

---

## 13. Emergency Access & Send Health Profile to Hospital

**Services:** Laravel Mail (e.g. SMTP), **HealthProfileMail**, **EmergencyAlertMail**

**Flow:**
1. User has a **health profile** (e.g. blood type, allergies, conditions, medications, emergency contacts) and optional **emergency contacts** with emails.
2. On **Emergency** / **Quick Risk** screen, user selects a **hospital** (from nearby list or manual entry), enters **hospital email**, and triggers “Send health profile.”
3. **HospitalController** builds **health profile** payload (user, profile, active medications, hospital info). It sends:
   - **HealthProfileMail** to the **hospital email** (for ER staff).
   - **EmergencyAlertMail** to each **emergency contact** that has an email (e.g. “User X is in emergency, going to Hospital Y”).
4. Mail is sent via Laravel’s mailer (SMTP, etc.). Count of sent emails is returned.

**Summary:** User triggers “send to hospital” → Health profile + alerts built → Email to hospital + emergency contacts.

---

## 14. Nearby Hospitals & Pharmacies

**Services:** Google Places API (Nearby Search)

**Flow:**
1. App requests **location** (GPS). User must grant permission.
2. **HospitalService** (frontend) calls **Google Places Nearby Search** with `type=hospital` or `type=pharmacy`, user lat/lng, and radius.
3. Results (name, address, lat/lng, rating, open now, etc.) are mapped and **sorted by distance**. Distance is computed (e.g. Haversine) for display.
4. **Quick Risk** uses hospitals; **Pharmacies** tab uses pharmacies. Optional **map** (e.g. Google Maps / static map) shows nearby locations; “Open in Google Maps” can deep-link to navigation.

**Summary:** User location → Google Places (hospitals/pharmacies) → Sort by distance → List ± map.

---

## 15. Medication Tracking & Reminders

**Services:** Laravel (DB), local notifications (Expo)

**Flow:**
1. User **adds medications** (name, dose, unit, purpose, schedule, etc.) via **MedicationController**. Data stored in **medications** and **medication_logs** (e.g. per dose per day).
2. **Upcoming:** Backend returns “today’s” doses (from `times_per_day` + logs). **Mark taken** creates/updates a **MedicationLog** for that slot.
3. **Schedule** and **history** endpoints support calendar view and adherence stats.
4. **Reminders:** The app can schedule **local notifications** (Expo) for medication times. Notifications are triggered by the device; no backend push required for basic reminders.

**Summary:** Add medications → Store schedule → Upcoming + mark taken → Optional local reminders.

---

## 16. Notifications (In-App)

**Services:** Laravel (DB)

**Flow:**
1. Backend creates **Notification** records (e.g. for new messages, appointment reminders, system alerts) and associates them with `user_id`.
2. **NotificationController** provides: list (paginated), filter by read/type, **mark as read**, **mark all read**, **unread count**, delete.
3. App fetches notifications via API and shows them in the **notifications** screen. Badge/count can reflect unread.

**Summary:** Backend creates notifications → API list/read/count → Display in app.

---

## 17. Authentication & Registration

**Services:** Laravel Sanctum, optional Google OAuth, OTP (e.g. SMS/email)

**Flow:**
1. **Register:** Email/password, validation, then create **User** and **Profile** as needed. **Role** can be `user` (patient) or `doctor`.
2. **Login:** Email/password → Sanctum **token** issued. Token used for subsequent API calls.
3. **Google OAuth:** App uses **Google OAuth** (Expo auth proxy / Web client). Frontend sends ID token to **`/google-auth`**; backend validates, finds or creates user, returns Sanctum token.
4. **OTP:** **Send OTP** and **Verify OTP** used for phone verification, password reset, etc. **Forgot / Reset password** use OTP or token-based flow.

**Summary:** Register/Login → Sanctum token; Google OAuth → same token; OTP for verify/reset.

---

## 18. Health Profile Management

**Services:** Laravel (DB)

**Flow:**
1. **Profile** holds demographic data, blood type, allergies, medical conditions, family history, emergency contacts, etc.
2. **ProfileController** (and user profile endpoints) support **create** and **get**. **AuthController** can **update profile picture** (often stored in S3).
3. Health profile is used for **emergency** emails, **hospital** send, and **Dr. Gemini** / **MedGemma** patient context when provided.

**Summary:** Create/update profile → Store in DB → Use in emergency, hospital, and AI context.

---

## 19. Translation (Lab Values, etc.)

**Services:** Google ML Kit Translate (on-device, optional), or stub/fallback

**Flow:**
1. **TranslationService** can use **react-native-mlkit-translate** for **offline** translation (e.g. lab value explanations, summary) when the app runs in a **custom dev client** (not Expo Go).
2. If ML Kit is unavailable, a **stub** returns original text or a “translation unavailable” message.
3. Used in **report detail** (e.g. translate summary or lab explanations to Arabic) and similar screens.

**Summary:** Optional ML Kit on-device translate → Stub when unavailable → Use in report detail etc.

---

## 20. Admin & Analytics

**Services:** Laravel (DB)

**Flow:**
1. **Admin** users (role or flag) access **AdminController** and **AdminAnalyticsController** via **`/admin`** routes (e.g. **admin** middleware).
2. **User management:** List users, view, suspend, activate, change role, delete.
3. **Analytics:** Dashboard, user growth, feature usage, health trends, system metrics, **AI usage** (e.g. OpenAI, Grok, MedGemma calls). Data is aggregated from DB and possibly logs.

**Summary:** Admin-only routes → User management + analytics (including AI usage).

---

## 21. Social Features (Share, Follow, Messaging)

**Services:** Laravel (DB)

**Flow:**
1. **Search** users (e.g. by phone), **follow** / **unfollow**, **followers** / **following**.
2. **Conversations** and **messages** between users (distinct from doctor–patient chat). **SocialController** handles send, list conversations, get conversation.
3. **Share:** User can **share** a **medical-chat conversation** (e.g. session report) to another user. **ConversationShareController** implements share; **shareable users** can be restricted (e.g. connections).

**Summary:** Search → Follow → Social messaging; share conversation reports to selected users.

---

## 22. Doctor Profile & Clinic

**Services:** Laravel (DB), Google Places (optional)

**Flow:**
1. **Doctor registration** creates a **User** with role `doctor` and **DoctorProfile** (e.g. specialty, clinic name, address).
2. **Clinic location** can use **Google Places Autocomplete** (e.g. **GooglePlacesAutocomplete** component) so doctor picks address + coordinates.
3. **Profile** endpoints: get, update. **Public profile** (e.g. for search) exposes limited doctor info.

**Summary:** Doctor registration → DoctorProfile + optional Google Places for clinic → Get/update profile.

---

## Service Summary Table

| Feature                     | Main services                          |
|----------------------------|----------------------------------------|
| Lab report analysis        | S3, OpenAI Assistant, Queue            |
| Report chat                | Ollama / MedGemma                      |
| Overall health report      | Ollama / MedGemma                      |
| Prescription analysis      | S3, Grok Vision, Queue                 |
| Medication chat            | Grok Chat                              |
| MedGemma AI assistant      | Ollama (± vision), S3                  |
| Doctor visit               | S3, OpenAI transcribe, Ollama/MedGemma |
| Dr. Gemini                 | Gemini (Vertex/API), S3                |
| Doctor connection          | Laravel DB                             |
| Doctor–patient chat        | Laravel DB, Reverb (WebSockets)        |
| Appointments               | Laravel DB                             |
| Prescriptions (doctor)     | Laravel DB                             |
| Emergency / Hospital email | Laravel Mail                           |
| Hospitals / Pharmacies     | Google Places                          |
| Medications & reminders    | Laravel DB, Expo local notifications   |
| Notifications              | Laravel DB                             |
| Auth                       | Sanctum, Google OAuth, OTP             |
| Health profile             | Laravel DB                             |
| Translation                | ML Kit (optional), stub                |
| Admin                      | Laravel DB                             |
| Social                     | Laravel DB                             |
| Doctor profile             | Laravel DB, Google Places (optional)   |

---

## Queue & Background Jobs

- **Queue:** Redis or database (configurable via `QUEUE_CONNECTION`).
- **Jobs:**
  - **`AnalyzeLabReportJob`:** S3 → OpenAI → save analysis.
  - **`AnalyzePrescriptionJob`:** S3 → Grok Vision → save analysis.
- Workers must run (e.g. `php artisan queue:work`) for these to process. Frontend polls for completion where relevant.

---

## Optional / Environment-Dependent

- **Reverb:** Required for real-time doctor–patient chat (WebSockets). If disabled, chat uses polling.
- **Redis:** Used for queue if `QUEUE_CONNECTION=redis`; otherwise DB queue.
- **Ollama:** Must be running locally (or on accessible host) for MedGemma and visit analysis.
- **ML Kit:** Only in custom dev build; otherwise translation uses stub.
- **Google Places / Maps:** For hospitals, pharmacies, clinic address; requires valid API key.

---

*This report reflects the current architecture. Implementation details can vary with configuration (e.g. which AI endpoints are used, which queue driver, or whether Reverb is enabled).*
