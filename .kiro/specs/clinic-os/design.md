# Design Document: Clinic OS

## Overview

Clinic OS is a **Clinic Flow Engine** — a multi-tenant SaaS platform for small clinics, independent doctors, and diagnostic labs in India. Where competitors optimize data management, Clinic OS optimizes **time and flow**. The system is designed as a Clinic Control System: every patient touchpoint from arrival to follow-up is orchestrated through a single, mobile-first interface.

The primary patient flow is: **Patient Arrives → Token Assigned → Waits in Queue → Doctor Sees → Prescription Created → WhatsApp Sent → Follow-up Scheduled → Reminder Sent → Patient Returns.**

**Phased delivery:**
- **Phase 1 (MVP — build this now):** Front Desk (Live Clinic Control Screen), Queue/Token system, Patient quick-add, Appointment scheduling, Simple prescriptions (with copy-from-last-visit), WhatsApp backbone (token confirmation + appointment reminder + prescription link + follow-up reminder), Follow-up engine
- **Phase 2 (after real-world validation):** Billing, public booking page, prescription templates, reports
- **Phase 3:** AI, voice, automation

**Phase 1 explicitly excludes:** billing, invoice generation, public booking page, prescription templates, complex filters, analytics. These are not cut because they're unimportant — they're cut because we need 2–3 real clinics using the system before we build them.

### Design Goals

- **Flow-first**: The Front Desk view is the primary entry point. Every design decision optimizes for patient throughput, not data entry.
- **Speed-first**: Every user-facing action completes in < 5 seconds. Read operations complete in < 2 seconds.
- **Zero training**: A new receptionist learns the system in ≤ 10 minutes. The three primary actions (add patient, assign token, call next) are always one tap away.
- **WhatsApp as backbone**: WhatsApp is the communication layer for every patient touchpoint — not a notification feature. Every step of the patient flow triggers a WhatsApp message.
- **Follow-up = revenue engine**: Automated follow-up reminders drive repeat visits. Clinics that use this never leave.
- **Tenant isolation**: Every data access is scoped to a `clinic_id`; no cross-tenant data leakage is possible at the application layer.
- **Fast onboarding**: A clinic owner can sign up, configure their clinic, and start booking appointments in under 10 minutes.
- **Mobile-first**: The React frontend is designed for small screens first, with responsive layouts for desktop.
- **Extensible integrations**: WhatsApp is mocked in MVP; the integration layer is designed to swap in real providers without changing business logic.

### Key Design Decisions

1. **Front Desk as primary entry point**: The default screen after login for `staff` and `owner` roles is the Front Desk view — not a dashboard. It shows the live queue, today's appointments, and one-tap actions. This is the "Clinic Control System" concept made concrete.
2. **NestJS modules per domain**: Each service (Auth, Clinic, Patient, Appointment, Prescription, FrontDesk, WhatsApp, Queue, FollowUp) maps to a NestJS module. This enforces clear boundaries and makes future extraction to microservices straightforward.
3. **Row-level tenant scoping via a shared guard**: A `ClinicScopeGuard` is applied globally to all authenticated routes. It injects `clinic_id` from the JWT into every repository query, preventing accidental cross-tenant reads.
4. **PDF generation server-side**: Prescriptions are rendered to PDF on the backend using `pdfkit` (Node.js). This avoids browser-side PDF quirks and keeps the download URL stable.
5. **WhatsApp as backbone, not feature**: The WhatsApp module is invoked at every patient touchpoint — token assignment, appointment reminder, prescription link, follow-up reminder. In mock mode, it writes JSON payloads to a local log file. The interface is identical to the real provider, so swapping is a configuration change only.
6. **UUIDs as primary keys**: All tables use UUID v4 primary keys to avoid enumeration attacks and to support future distributed ID generation.
7. **BullMQ + Redis for job scheduling**: All delayed/scheduled jobs (appointment reminders, follow-up reminders) use BullMQ backed by Redis. This replaces in-memory/cron scheduling, providing persistence across restarts, visibility into the job queue, and reliable at-least-once delivery.
8. **S3-compatible PDF storage**: Prescription PDFs are stored in an S3-compatible object store (AWS S3 in production, MinIO locally). A `StorageProvider` interface abstracts the backend so local filesystem fallback works in development without code changes.
9. **Per-clinic daily token sequences**: The queue token counter is stored in the `QUEUE_TOKENS` table and computed as `MAX(token_number) + 1` per `(clinic_id, queue_date)`. No separate counter table is needed; the sequence resets naturally each day.
10. **Hard speed KPIs at the service layer**: Token assignment and call-next complete in < 1 second. Quick-add (patient + token) completes in < 3 seconds. All other writes complete in < 5 seconds. All reads complete in < 2 seconds. PDF generation has a 5-second hard timeout returning HTTP 504 on breach. These are not aspirational — they are enforced via indexed queries and service-layer timeouts.
11. **Auditability**: All records carry `created_at` / `updated_at` timestamps; WhatsApp messages are logged with delivery status.

---

## Architecture

### Patient Flow (Primary Axis)

The architecture is organized around the patient flow. Every module exists to serve a step in this flow:

```mermaid
graph LR
    A[Patient Arrives] --> B[Token Assigned\nQueue Module]
    B --> C[WhatsApp:\nToken Confirmation]
    C --> D[Waits in Queue\nFront Desk View]
    D --> E[Doctor Sees\nAppointment Module]
    E --> F[Prescription Created\nPrescription Module]
    F --> G[WhatsApp:\nPrescription Link]
    G --> H[Follow-up Scheduled\nFollow-up Module]
    H --> I[WhatsApp:\nFollow-up Reminder]
    I --> J[Patient Returns\n→ Revenue]

    style B fill:#4CAF50,color:#fff
    style D fill:#2196F3,color:#fff
    style C fill:#25D366,color:#fff
    style G fill:#25D366,color:#fff
    style I fill:#25D366,color:#fff
    style J fill:#FF9800,color:#fff
```

### High-Level Architecture

```mermaid
graph TD
    subgraph "Client (Phase 1 MVP)"
        A[React SPA\nVite + Tailwind\nFront Desk as default screen]
    end

    subgraph "Client (Phase 2)"
        B[Public Booking Page\n/clinic/:slug]
    end

    subgraph "API Gateway / NestJS App"
        subgraph "Phase 1 - MVP"
            C[Auth Module]
            D[Clinic Module]
            E[Patient Module]
            F[Appointment Module]
            G[Prescription Module]
            I[Front Desk Module]
            J[WhatsApp Module\ncommunication backbone]
            K2[Queue Module\nprimary entry point]
            L2[FollowUp Module\nrevenue engine]
        end
        subgraph "Phase 2"
            H[Billing Module]
            PT[Prescription Templates Module]
        end
    end

    subgraph Data Layer
        K[(PostgreSQL)]
        L[S3-compatible Storage\nAWS S3 / MinIO]
        M[WhatsApp Log File\nmock mode]
        N[(Redis\nBullMQ)]
    end

    A -->|REST + JWT| C
    A -->|REST + JWT| D
    A -->|REST + JWT| E
    A -->|REST + JWT| F
    A -->|REST + JWT| G
    A -->|REST + JWT| H
    A -->|REST + JWT| I
    A -->|REST + JWT| K2
    A -->|REST + JWT| L2
    B -->|REST unauthenticated| F
    B -->|REST unauthenticated| D

    C --> K
    D --> K
    E --> K
    F --> K
    G --> K
    H --> K
    I --> K
    K2 --> K
    L2 --> K
    G --> L
    J --> M
    J --> K
    J --> N
    L2 --> N
    K2 --> J
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant NestJS
    participant JwtGuard
    participant ClinicScopeGuard
    participant Controller
    participant Service
    participant Repository
    participant PostgreSQL

    Client->>NestJS: HTTP Request + Bearer JWT
    NestJS->>JwtGuard: Validate JWT
    JwtGuard-->>NestJS: { userId, clinicId, role }
    NestJS->>ClinicScopeGuard: Inject clinicId into request context
    NestJS->>Controller: Route handler
    Controller->>Service: Business logic call
    Service->>Repository: Query with clinicId filter
    Repository->>PostgreSQL: SQL with WHERE clinic_id = $1
    PostgreSQL-->>Repository: Result rows
    Repository-->>Service: Domain objects
    Service-->>Controller: Response DTO
    Controller-->>Client: HTTP Response
```

### Deployment Architecture

```
Docker Compose (development / single-server production)
├── nginx          (reverse proxy, serves React SPA)
├── api            (NestJS app, managed by PM2 inside container)
├── postgres       (PostgreSQL 15)
├── redis          (Redis 7 — BullMQ job queue for WhatsApp and follow-up reminders)
└── minio          (S3-compatible object store for PDF storage; replaced by AWS S3 in production)
```

---

## Components and Interfaces

### Auth Module

**Responsibilities**: User registration, login, JWT issuance, password hashing.

```
POST /auth/signup
  Body: { email, password, clinicName }
  Response 201: { accessToken, user: { id, email, role, clinicId } }
  Response 409: { message: "Email already registered" }

POST /auth/login
  Body: { email, password }
  Response 200: { accessToken, user: { id, email, role, clinicId } }
  Response 401: { message: "Invalid credentials" }
```

**JWT Payload**:
```json
{
  "sub": "<userId>",
  "clinicId": "<clinicId>",
  "role": "owner | doctor | staff",
  "iat": 1700000000,
  "exp": 1700086400
}
```

### Clinic Module

**Responsibilities**: Clinic profile management, slug generation, configuration.

```
GET  /clinic/me
  Response 200: ClinicDto

PATCH /clinic/me
  Body: Partial<{ name, address, phone, logoUrl, workingHours }>
  Response 200: ClinicDto
  Response 400: { message: "phone must be E.164 format" }
```

**Slug Generation Algorithm**:
1. Lowercase the clinic name, replace spaces with hyphens, strip non-alphanumeric characters.
2. Check uniqueness in the database.
3. If collision, append `-2`, `-3`, etc. until unique.

### Patient Module

**Responsibilities**: Patient CRUD, search, visit history.

```
POST   /patients
GET    /patients?search=&page=&limit=
GET    /patients/:id
PATCH  /patients/:id
GET    /patients/:id/history
```

All endpoints require a valid JWT. The `clinic_id` is injected from the JWT — never from the request body.

### Appointment Module

**Responsibilities**: Appointment lifecycle, conflict detection, public booking.

```
POST   /appointments
GET    /appointments?from=&to=&status=&doctorId=
GET    /appointments/:id
PATCH  /appointments/:id/status   Body: { status: "completed" | "cancelled" }

# Public (no auth)
GET    /public/clinics/:slug
POST   /public/clinics/:slug/book
```

**Status State Machine**:
```
scheduled ──► completed
scheduled ──► cancelled
```
Any other transition returns HTTP 422 with `{ validTransitions: ["completed", "cancelled"] }`.

### Prescription Module *(Phase 1)*

**Responsibilities**: Prescription creation, PDF generation, download. Doctor fast-prescription flow: open patient → see last prescription → copy or write new → save with optional follow-up date. Everything in one screen, no navigation required.

**Doctor View screen layout** (what the doctor sees when they open a patient):
```
┌─────────────────────────────────────────┐
│  Rahul Sharma, 34M                      │
│  Last visit: 12 Jan — Paracetamol 500mg │
│  ┌─────────────────────────────────┐    │
│  │ Copy last prescription          │    │
│  └─────────────────────────────────┘    │
├─────────────────────────────────────────┤
│  New Prescription                       │
│  Medicines: [+ Add medicine]            │
│  Notes: ___________________________     │
│  Follow-up date: [date picker]          │
│  ┌──────────┐                          │
│  │   Save   │  → WhatsApp sent auto    │
│  └──────────┘                          │
└─────────────────────────────────────────┘
```

**Fast-prescription flow**: Doctor opens patient → last prescription is pre-loaded in the same response → taps "Copy last prescription" → edits if needed → saves. Total: 3 taps, < 10 seconds.

```
POST /prescriptions
  Body: { appointmentId, clinicalNotes?, medicines: [...], copyFromPrescriptionId?: string, followUpDate?: string }
  Response 201: PrescriptionDto
  # followUpDate triggers follow-up creation in the same request — no separate call needed

GET  /prescriptions/:id/pdf
  Response 200: application/pdf (binary)
  Response 403: if clinic_id mismatch
```

**Patient detail response includes last prescription** (to enable the fast-prescription flow without a second request):
```
GET /patients/:id
  Response 200: {
    ...PatientDto,
    lastPrescription: PrescriptionSummaryDto | null  // most recent by created_at
  }
```

**PDF Generation**: Uses `pdfkit`. The PDF includes clinic name, doctor name, patient name, date, clinical notes, and a formatted medicines table. Generation must complete within 5 seconds.

### Billing Module *(Phase 2 — not in MVP)*

**Responsibilities**: Payment recording, invoice generation.

```
POST /payments
  Body: { appointmentId, amount, paymentMethod, notes? }
  Response 201: PaymentDto

GET  /payments?from=&to=&method=&page=&limit=
GET  /invoices/:appointmentId
```

**Invoice Number Format**: `INV-{clinicId-prefix}-{YYYYMMDD}-{sequence}` (e.g., `INV-ABCD-20240115-001`).

### Front Desk Module *(Phase 1 — Primary Entry Point / Killer Feature)*

**Responsibilities**: Live queue status, today's appointments, quick-add patient, call-next-token, upcoming follow-ups alert. This is the default screen for `staff` and `owner` roles after login. It is the complete operational interface — a receptionist should never need to leave this screen during a normal clinic day.

**Live Clinic Control Screen layout** (what the receptionist sees):
```
┌─────────────────────────────────────────┐
│  Now Serving: 12        Waiting: 8      │
│  ┌──────────────┐  ┌──────────────┐    │
│  │  Call Next ▶ │  │ + Add Patient│    │
│  └──────────────┘  └──────────────┘    │
├─────────────────────────────────────────┤
│  Today's Appointments                   │
│  09:00  Rahul Sharma      ● scheduled  │
│  09:30  Priya Patel       ✓ completed  │
│  10:00  Amit Kumar        ● scheduled  │
├─────────────────────────────────────────┤
│  ⚠ 3 follow-ups due this week          │
└─────────────────────────────────────────┘
```

**Micro-UX interaction states** (what happens after each action):

| Action | Immediate UI response | Background |
|---|---|---|
| Tap "Call Next" | "Now Serving" number increments instantly; called patient row highlights green; patient name shown prominently | POST /front-desk/queue/next; queue state pushed to all sessions |
| Tap "Add Patient" | Slide-up form (name + phone); on confirm: token number shown in success banner; waiting count increments | POST /front-desk/quick-add; WhatsApp confirmation enqueued |
| New token assigned (any device) | Waiting count updates within 3s on all active sessions | Polling or SSE on GET /front-desk |
| Empty queue, tap "Call Next" | Button disabled; shows "No patients waiting" inline — no modal, no navigation | 404 handled client-side |
| Follow-up alert badge | Tapping badge shows inline list of due follow-ups; no navigation away from screen | GET /followups/upcoming |

**Daily addiction loop** (this is why clinics don't leave):
```
Morning:   Staff opens app → Front Desk shows today's queue (empty) + appointments
           → First patient arrives → Add Patient → Token 1 assigned → WhatsApp sent to patient

During:    Doctor calls next → sees patient → creates prescription → WhatsApp PDF link sent
           → Doctor sets follow-up date → reminder auto-scheduled in BullMQ

Evening:   Queue winds down → follow-up badge shows tomorrow's reminders
           → System sends WhatsApp reminders automatically overnight

Next day:  Patient gets WhatsApp → calls clinic → books again → clinic revenue grows
           → Staff opens app → cycle repeats
```

This loop requires zero manual work from staff after the initial patient add. That's the retention moat.

**Onboarding flow** (4 steps, no config screens):
```
Step 1: Sign up (email + password + clinic name)
Step 2: Clinic auto-created with defaults (9am–6pm Mon–Sat working hours)
Step 3: Front Desk opens immediately — no setup wizard, no profile completion required
Step 4: Tap "Add Patient" → add first patient → done
```
Total time: < 3 minutes from signup to first token assigned.

**Speed KPIs for this screen:**
- Page load / GET /front-desk: < 2 seconds
- Call Next (POST /front-desk/queue/next): < 1 second
- Quick-add patient + token (POST /front-desk/quick-add): < 3 seconds
- Queue state refresh (polling or SSE): every 3 seconds

```
GET /front-desk
  Response 200: {
    queueNowServing: number,         // current "now serving" token for today
    queueWaiting: number,            // patients waiting in today's queue
    upcomingFollowups: number,       // follow-ups due within next 7 days
    todayAppointmentsList: AppointmentSummaryDto[]  // sorted by scheduled_at ASC
  }

POST /front-desk/queue/next
  Response 200: { tokenNumber, patientName, phone, calledAt }
  Response 404: { message: "No patients waiting in queue" }

POST /front-desk/quick-add
  Body: { patientName, phone, gender?, age? }
  Response 201: { patient: PatientDto, token: QueueTokenDto }
```

The `quick-add` action creates a Patient record and assigns a Token in a single atomic transaction. Queries are indexed on `clinic_id` + `queue_date` and `clinic_id` + `scheduled_at`.

### WhatsApp Module *(Communication Backbone — Phase 1)*

**Responsibilities**: Message enqueueing, delivery logging, mock mode. WhatsApp is the communication layer for **every patient touchpoint** — not a notification feature. Every step of the patient flow triggers a WhatsApp message.

**Patient touchpoints covered:**
| Touchpoint | Message Type | Trigger | Message includes |
|---|---|---|---|
| Token assigned | `token_confirmation` | Queue_Service assigns token | Clinic name, token number, position in queue |
| Appointment reminder | `appointment_reminder` | 1 hour before scheduled_at | Clinic name, doctor name, appointment time |
| Prescription ready | `prescription_link` | PDF generated | Clinic name, PDF download link |
| Follow-up reminder | `follow_up_reminder` | 24 hours before follow_up_date | Clinic name, clinic phone number, follow-up date |

Every message includes the clinic's name so patients associate the communication with the clinic, not an unknown number. The follow-up reminder includes the clinic's phone number so patients can call to confirm — this is the retention loop that drives repeat visits.

**Interface** (internal, not exposed via REST):
```typescript
interface WhatsAppService {
  sendTokenConfirmation(token: QueueToken): Promise<void>;
  sendAppointmentReminder(appointment: Appointment): Promise<void>;
  sendPrescriptionLink(prescription: Prescription, pdfUrl: string): Promise<void>;
  sendFollowUpReminder(followUp: FollowUp): Promise<void>;
  logMessage(entry: MessageLogEntry): Promise<void>;
}
```

**Mock Mode**: When `WHATSAPP_MODE=mock`, messages are written to `./logs/whatsapp.log` as newline-delimited JSON. The `WhatsAppProvider` interface is implemented by both `MockWhatsAppProvider` and `RealWhatsAppProvider`.

**Reminder Scheduling (BullMQ)**: All delayed jobs are enqueued into a BullMQ queue backed by Redis. On appointment creation, a job is added with a `delay` of `(scheduled_at - 1 hour - now)` milliseconds. On follow-up creation (or daily scan), a job is added with a `delay` of `(follow_up_date - 24 hours - now)` milliseconds. BullMQ workers process jobs and invoke the `WhatsAppService`. This replaces the previous in-memory/cron approach.

**BullMQ Queue Names**:
- `whatsapp:appointment-reminders` — appointment reminder jobs
- `whatsapp:followup-reminders` — follow-up reminder jobs

### Prescription Module (Storage Update) *(Phase 1)*

**PDF Storage**: Prescription PDFs are stored in an S3-compatible object store via a `StorageProvider` interface:

```typescript
interface StorageProvider {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>; // returns public URL
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
}
```

- **Production**: `S3StorageProvider` using AWS SDK v3, bucket configured via `PDF_STORAGE_BUCKET` env var.
- **Development**: `MinioStorageProvider` pointing to the local MinIO container, or `LocalStorageProvider` writing to `./uploads/` with a local file URL.
- The `pdf_url` stored in the `prescriptions` table is the public or signed URL returned by the provider.
- PDF key format: `prescriptions/{clinic_id}/{prescription_id}.pdf`

### Queue Module *(Phase 1 — Primary Entry Point)*

**Responsibilities**: Walk-in token assignment, "now serving" advancement, queue status, WhatsApp token confirmation. The queue is the first action taken when any patient arrives at the clinic.

```
POST /queue/tokens
  Body: { patientName, phone }
  Response 201: { tokenNumber, queueDate, issuedAt, waitingPosition }
  # Also triggers WhatsApp token_confirmation message if phone is provided

GET  /queue/status
  Response 200: { nowServing: number, waiting: number, queueDate: string }

POST /queue/next
  Response 200: { tokenNumber, patientName, phone, calledAt }
  Response 404: { message: "No patients waiting in queue" }

GET  /queue/tokens/:tokenNumber/waiting-time
  Response 200: { tokenNumber, issuedAt, waitingMinutes: number }
```

All endpoints require a valid JWT. Token numbers are scoped to `(clinic_id, queue_date)` and reset to 1 each calendar day. All queue write operations must complete within 5 seconds.

**Token Assignment Logic**:
```sql
-- Atomic token assignment using a transaction
BEGIN;
SELECT COALESCE(MAX(token_number), 0) + 1
  FROM queue_tokens
  WHERE clinic_id = $1 AND queue_date = CURRENT_DATE
  FOR UPDATE;
-- Insert with the computed token_number
COMMIT;
```

### Follow-up Module *(Phase 1 — Repeat Business Automation)*

**Responsibilities**: Follow-up scheduling from prescriptions, chronic patient tagging, BullMQ reminder enqueueing. Follow-ups are the primary revenue retention mechanism — automated reminders drive repeat visits without any staff effort.

```
GET  /followups?status=pending|completed&from=&to=
  Response 200: FollowUpDto[]

PATCH /followups/:id/complete
  Response 200: FollowUpDto

GET  /followups/upcoming
  Response 200: { count: number, followups: FollowUpDto[] }  // due within 7 days
```

**Follow-up Creation Flow**:
1. Doctor creates a Prescription with an optional `follow_up_date` field.
2. If `follow_up_date` is present, `Prescription_Service` calls `FollowUp_Service.create(...)`.
3. `FollowUp_Service` inserts a `FOLLOW_UPS` record and enqueues a BullMQ job on the `whatsapp:followup-reminders` queue with delay = `(follow_up_date - 24h - now)`.

**Chronic Patient Tagging**:
- After every appointment status transition to `completed`, `Appointment_Service` calls `Patient_Service.refreshChronicTag(patientId)`.
- `refreshChronicTag` counts completed appointments for the patient; if count ≥ 3, sets `is_chronic = true`.

---

## Data Models

### Entity Relationship Diagram

```mermaid
erDiagram
    CLINICS {
        uuid id PK
        string name
        string slug UK
        string address
        string phone
        string logo_url
        jsonb working_hours
        timestamp created_at
        timestamp updated_at
    }

    USERS {
        uuid id PK
        uuid clinic_id FK
        string email UK
        string password_hash
        string role
        timestamp created_at
        timestamp updated_at
    }

    PATIENTS {
        uuid id PK
        uuid clinic_id FK
        string full_name
        int age
        string phone
        string gender
        text medical_history
        boolean is_chronic
        timestamp created_at
        timestamp updated_at
    }

    APPOINTMENTS {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid doctor_id FK
        timestamp scheduled_at
        string status
        text notes
        timestamp created_at
        timestamp updated_at
    }

    PRESCRIPTIONS {
        uuid id PK
        uuid clinic_id FK
        uuid appointment_id FK
        uuid patient_id FK
        uuid doctor_id FK
        text clinical_notes
        jsonb medicines
        string pdf_url
        date follow_up_date
        timestamp created_at
        timestamp updated_at
    }

    PAYMENTS {
        uuid id PK
        uuid clinic_id FK
        uuid appointment_id FK
        bigint amount_paise
        string payment_method
        text notes
        timestamp created_at
        timestamp updated_at
    }

    INVOICES {
        uuid id PK
        uuid clinic_id FK
        uuid appointment_id FK
        string invoice_number UK
        jsonb line_items
        bigint total_paise
        string status
        timestamp created_at
        timestamp updated_at
    }

    WHATSAPP_LOGS {
        uuid id PK
        uuid clinic_id FK
        string recipient_phone
        string message_type
        jsonb payload
        string delivery_status
        timestamp sent_at
        timestamp created_at
        timestamp updated_at
    }

    QUEUE_TOKENS {
        uuid id PK
        uuid clinic_id FK
        int token_number
        date queue_date
        string patient_name
        string phone
        timestamp issued_at
        timestamp called_at
        timestamp created_at
        timestamp updated_at
    }

    FOLLOW_UPS {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid prescription_id FK
        date scheduled_date
        string status
        timestamp reminded_at
        timestamp created_at
        timestamp updated_at
    }

    PRESCRIPTION_TEMPLATES {
        uuid id PK
        uuid clinic_id FK
        uuid doctor_id FK
        string name
        jsonb medicines
        timestamp created_at
        timestamp updated_at
    }

    CLINICS ||--o{ USERS : "has"
    CLINICS ||--o{ PATIENTS : "has"
    CLINICS ||--o{ APPOINTMENTS : "has"
    CLINICS ||--o{ PRESCRIPTIONS : "has"
    CLINICS ||--o{ PAYMENTS : "has"
    CLINICS ||--o{ INVOICES : "has"
    CLINICS ||--o{ WHATSAPP_LOGS : "has"
    CLINICS ||--o{ QUEUE_TOKENS : "has"
    CLINICS ||--o{ FOLLOW_UPS : "has"
    CLINICS ||--o{ PRESCRIPTION_TEMPLATES : "has"
    PATIENTS ||--o{ APPOINTMENTS : "has"
    PATIENTS ||--o{ FOLLOW_UPS : "has"
    APPOINTMENTS ||--o| PRESCRIPTIONS : "has"
    APPOINTMENTS ||--o| PAYMENTS : "has"
    APPOINTMENTS ||--o| INVOICES : "has"
    PRESCRIPTIONS ||--o{ FOLLOW_UPS : "triggers"
    USERS ||--o{ APPOINTMENTS : "doctors"
    USERS ||--o{ PRESCRIPTIONS : "doctors"
    USERS ||--o{ PRESCRIPTION_TEMPLATES : "doctors"
```

### PostgreSQL Schema (Key Tables)

```sql
-- All tables follow this pattern: UUID PK, clinic_id FK, timestamps

CREATE TABLE clinics (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  slug          VARCHAR(255) NOT NULL UNIQUE,
  address       TEXT,
  phone         VARCHAR(20),
  logo_url      TEXT,
  working_hours JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id     UUID NOT NULL REFERENCES clinics(id),
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'doctor', 'staff')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE patients (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id       UUID NOT NULL REFERENCES clinics(id),
  full_name       VARCHAR(255) NOT NULL,
  age             INT,
  phone           VARCHAR(20),
  gender          VARCHAR(20),
  medical_history TEXT,
  is_chronic      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE appointments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id    UUID NOT NULL REFERENCES clinics(id),
  patient_id   UUID NOT NULL REFERENCES patients(id),
  doctor_id    UUID NOT NULL REFERENCES users(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'scheduled'
                 CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE prescriptions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      UUID NOT NULL REFERENCES clinics(id),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  patient_id     UUID NOT NULL REFERENCES patients(id),
  doctor_id      UUID NOT NULL REFERENCES users(id),
  clinical_notes TEXT,
  medicines      JSONB NOT NULL DEFAULT '[]',
  pdf_url        TEXT,
  follow_up_date DATE,                          -- optional follow-up date
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      UUID NOT NULL REFERENCES clinics(id),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  amount_paise   BIGINT NOT NULL CHECK (amount_paise > 0),
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'upi', 'card')),
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      UUID NOT NULL REFERENCES clinics(id),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  invoice_number VARCHAR(100) NOT NULL UNIQUE,
  line_items     JSONB NOT NULL DEFAULT '[]',
  total_paise    BIGINT NOT NULL DEFAULT 0,
  status         VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('paid', 'pending')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE whatsapp_logs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id        UUID NOT NULL REFERENCES clinics(id),
  recipient_phone  VARCHAR(20) NOT NULL,
  message_type     VARCHAR(50) NOT NULL
                     CHECK (message_type IN (
                       'token_confirmation',
                       'appointment_reminder',
                       'prescription_link',
                       'booking_confirmation',
                       'follow_up_reminder'
                     )),
  payload          JSONB,
  delivery_status  VARCHAR(20) NOT NULL DEFAULT 'sent'
                     CHECK (delivery_status IN ('sent', 'failed')),
  sent_at          TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Queue token table: one row per walk-in patient per day per clinic
CREATE TABLE queue_tokens (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id    UUID NOT NULL REFERENCES clinics(id),
  token_number INT NOT NULL,
  queue_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  patient_name VARCHAR(255) NOT NULL,
  phone        VARCHAR(20),
  issued_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  called_at    TIMESTAMPTZ,                      -- NULL until staff calls this token
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (clinic_id, queue_date, token_number)   -- token numbers unique per clinic per day
);

-- Follow-up table: one row per scheduled follow-up
CREATE TABLE follow_ups (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id       UUID NOT NULL REFERENCES clinics(id),
  patient_id      UUID NOT NULL REFERENCES patients(id),
  prescription_id UUID NOT NULL REFERENCES prescriptions(id),
  scheduled_date  DATE NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'completed', 'cancelled')),
  reminded_at     TIMESTAMPTZ,                   -- set when WhatsApp reminder is sent
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prescription template table: reusable medicine lists per doctor per clinic
CREATE TABLE prescription_templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id   UUID NOT NULL REFERENCES clinics(id),
  doctor_id   UUID NOT NULL REFERENCES users(id),
  name        VARCHAR(255) NOT NULL,
  medicines   JSONB NOT NULL DEFAULT '[]',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_clinic_id ON users(clinic_id);
CREATE INDEX idx_patients_clinic_id ON patients(clinic_id);
CREATE INDEX idx_patients_phone ON patients(clinic_id, phone);
CREATE INDEX idx_appointments_clinic_date ON appointments(clinic_id, scheduled_at);
CREATE INDEX idx_appointments_doctor ON appointments(clinic_id, doctor_id, scheduled_at);
CREATE INDEX idx_prescriptions_clinic ON prescriptions(clinic_id);
CREATE INDEX idx_payments_clinic_date ON payments(clinic_id, created_at);
CREATE INDEX idx_whatsapp_logs_clinic ON whatsapp_logs(clinic_id, sent_at);
CREATE INDEX idx_queue_tokens_clinic_date ON queue_tokens(clinic_id, queue_date);
CREATE INDEX idx_follow_ups_clinic_date ON follow_ups(clinic_id, scheduled_date);
CREATE INDEX idx_follow_ups_patient ON follow_ups(clinic_id, patient_id);
CREATE INDEX idx_prescription_templates_clinic ON prescription_templates(clinic_id, doctor_id);
```

### Medicine Item Schema (JSONB)

```typescript
interface MedicineItem {
  name: string;       // e.g. "Paracetamol 500mg"
  dosage: string;     // e.g. "1 tablet"
  frequency: string;  // e.g. "twice daily"
  duration: string;   // e.g. "5 days"
}
```

### Working Hours Schema (JSONB)

```typescript
interface WorkingHours {
  [day: string]: {   // "monday" | "tuesday" | ... | "sunday"
    open: string;    // "09:00" (HH:MM, 24h)
    close: string;   // "18:00"
    closed: boolean;
  };
}
```

### Queue Token Status

A token is considered **waiting** when `called_at IS NULL`. It is considered **called** when `called_at IS NOT NULL`. The "now serving" number for a clinic on a given date is `MAX(token_number) WHERE called_at IS NOT NULL`, or 0 if no tokens have been called yet.

### Follow-up Status Values

| Status | Meaning |
|---|---|
| `pending` | Follow-up is scheduled; patient has not yet returned |
| `completed` | Patient attended the follow-up visit |
| `cancelled` | Follow-up was cancelled by doctor or patient |


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Signup atomicity — user and clinic are created together

*For any* valid signup input (email, password, clinic name), after a successful signup call, both a user record with the `owner` role and a clinic record must exist, and the user's `clinic_id` must reference the newly created clinic.

**Validates: Requirements 1.1**

---

### Property 2: JWT payload completeness

*For any* registered user, after a successful login, the decoded JWT must contain the user's `sub` (user ID), `clinicId`, and `role` fields, and the token expiry must be approximately 24 hours from issuance.

**Validates: Requirements 1.2**

---

### Property 3: Invalid JWT always returns 401

*For any* string that is not a valid, unexpired JWT signed by the server (including expired tokens, tampered tokens, and random strings), a request to any protected endpoint using that string as a Bearer token must return HTTP 401.

**Validates: Requirements 1.3**

---

### Property 4: Password storage uses bcrypt with sufficient cost

*For any* password submitted during signup, the stored value in the database must be a bcrypt hash with a cost factor of at least 10 (i.e., the hash string begins with `$2b$10$` or higher).

**Validates: Requirements 1.5**

---

### Property 5: Slug uniqueness across all clinic names

*For any* set of clinic names (including identical names), the slugs generated for each clinic must all be distinct, URL-safe strings, and each slug must be derivable from its clinic's name.

**Validates: Requirements 2.1, 2.6**

---

### Property 6: Invalid phone numbers are rejected

*For any* string that does not conform to the E.164 format (i.e., does not match `^\+[1-9]\d{7,14}$`), submitting it as a phone number in a clinic update or patient creation request must return HTTP 400.

**Validates: Requirements 2.4, 3.7**

---

### Property 7: Tenant isolation — all data reads and writes are scoped to clinic_id

*For any* authenticated user belonging to clinic A, all data returned by any list or detail endpoint must have `clinic_id` equal to clinic A's ID. Furthermore, any attempt to read or modify a record whose `clinic_id` is not clinic A's must return HTTP 403 — never HTTP 200 or HTTP 404.

**Validates: Requirements 3.2, 3.4, 3.5, 4.5, 5.2, 5.5, 7.2, 7.5, 8.1, 10.2, 10.5**

---

### Property 8: Patient visit history is chronologically ordered

*For any* patient with multiple appointments and prescriptions, the visit history endpoint must return all linked appointments and prescriptions sorted in ascending chronological order by their `scheduled_at` / `created_at` timestamp.

**Validates: Requirements 3.6**

---

### Property 9: New appointments always start in `scheduled` status

*For any* valid appointment creation (whether via authenticated API or public booking page), the resulting appointment record must have `status = 'scheduled'`.

**Validates: Requirements 4.2, 9.3**

---

### Property 10: Invalid appointment status transitions return 422

*For any* appointment status transition that is not in the set of permitted transitions (`scheduled → completed`, `scheduled → cancelled`), the request must return HTTP 422 with a body containing the list of valid transitions from the current status.

**Validates: Requirements 4.4**

---

### Property 11: Doctor double-booking is rejected with 409

*For any* two appointments for the same doctor within the same clinic whose time slots overlap, the second creation attempt must return HTTP 409.

**Validates: Requirements 4.6**

---

### Property 12: Appointment filter results always match the applied filter criteria

*For any* combination of filter parameters (status, doctor_id, date range), all appointments returned by the list endpoint must satisfy every applied filter condition.

**Validates: Requirements 4.7**

---

### Property 13: Medicines array round-trip serialization

*For any* valid medicines array (a list of objects each containing `name`, `dosage`, `frequency`, and `duration`), serializing it to JSON and deserializing it must produce a structurally equivalent array with all field values preserved.

**Validates: Requirements 5.6, 5.7**

---

### Property 14: Generated PDF contains all required prescription fields

*For any* prescription record, the PDF generated by the Prescription_Service must contain text matching the clinic name, doctor name, patient name, date, clinical notes, and each medicine's name from the medicines array.

**Validates: Requirements 5.3**

---

### Property 15: WhatsApp log entries are complete and phone numbers are E.164-formatted

*For any* outbound WhatsApp message attempt, the resulting log entry must contain: a non-null `recipient_phone` in E.164 format, a non-null `message_type`, a non-null `sent_at` timestamp, and a `delivery_status` of either `sent` or `failed`.

**Validates: Requirements 6.3, 6.6**

---

### Property 16: Appointment creation triggers a WhatsApp reminder log entry

*For any* appointment created with status `scheduled`, a corresponding WhatsApp log entry of type `appointment_reminder` must be created with the patient's phone number as the recipient.

**Validates: Requirements 6.1**

---

### Property 17: Prescription PDF generation triggers a WhatsApp message log entry

*For any* prescription for which a PDF is generated, a corresponding WhatsApp log entry of type `prescription_link` must be created with the patient's phone number as the recipient and a non-null PDF URL in the payload.

**Validates: Requirements 6.2**

---

### Property 18: Non-positive payment amounts are rejected

*For any* payment amount that is zero or negative (in paise), the payment creation request must return HTTP 400.

**Validates: Requirements 7.6**

---

### Property 19: Payment creation transitions invoice status to `paid`

*For any* appointment that has an associated invoice with status `pending`, creating a payment record for that appointment must result in the invoice's status being updated to `paid`.

**Validates: Requirements 7.4**

---

### Property 20: Invoice records contain all required fields

*For any* payment creation, the resulting invoice record must contain a non-null `invoice_number`, non-null clinic details, non-null patient name, a non-empty `line_items` array, a non-null `total_paise`, and a `status` of either `paid` or `pending`.

**Validates: Requirements 7.3**

---

### Property 21: Front Desk metrics reflect only the requesting clinic's data

*For any* clinic with a known set of appointments, queue tokens, and follow-ups, the Front Desk data returned for that clinic must exactly match the counts and totals computed from that clinic's data alone — not data from any other clinic.

**Validates: Requirements 8.1, 8.3**

---

### Property 22: Public booking page response contains clinic details and available slots

*For any* registered clinic slug, the public booking page response must contain the clinic's name, address, phone number, and a list of available time slots that fall within the clinic's configured working hours and do not overlap with existing appointments.

**Validates: Requirements 9.2, 9.6**

---

### Property 23: Public booking confirmation triggers a WhatsApp message

*For any* successful booking submitted via the public booking page, a WhatsApp log entry of type `booking_confirmation` must be created with the submitted phone number as the recipient.

**Validates: Requirements 9.5**

---

### Property 24: Record updates always advance `updated_at`

*For any* record that is modified, the `updated_at` timestamp after the modification must be strictly greater than the `updated_at` timestamp before the modification, while `created_at` must remain unchanged.

**Validates: Requirements 10.4**

---

### Property 25: Token assignment is sequential and complete per clinic per day

*For any* clinic and any sequence of walk-in arrivals on a given date, each newly assigned token number must equal the previous maximum token number for that clinic+date plus one (or 1 if no tokens exist yet), and the resulting token record must contain non-null values for `patient_name`, `token_number`, `clinic_id`, `queue_date`, and `issued_at`.

**Validates: Requirements 11.1, 11.2**

---

### Property 26: Calling the next token advances now-serving and records called_at

*For any* queue state where at least one token is waiting (i.e., `called_at IS NULL`), calling the next token must increment the "now serving" counter by exactly 1 and set a non-null `called_at` timestamp on the called token record.

**Validates: Requirements 11.3, 11.4**

---

### Property 27: Queue waiting count equals issued minus called

*For any* clinic queue state on a given date, the waiting count returned by the queue status endpoint must equal the total number of tokens issued for that clinic+date minus the number of tokens that have been called (i.e., have a non-null `called_at`).

**Validates: Requirements 11.5**

---

### Property 28: Token sequences are independent per clinic

*For any* two distinct clinics A and B, issuing tokens for clinic A must not affect the token numbering sequence for clinic B. Specifically, the next token number for clinic B must equal `MAX(clinic_B_tokens) + 1` regardless of how many tokens clinic A has issued.

**Validates: Requirements 11.7**

---

### Property 29: Follow-up record is created when prescription includes a follow-up date

*For any* prescription created with a non-null `follow_up_date`, a corresponding `FOLLOW_UPS` record must be created containing non-null values for `patient_id`, `clinic_id`, `prescription_id`, and `scheduled_date`, with `status = 'pending'`.

**Validates: Requirements 12.1, 12.2**

---

### Property 30: Chronic patient tagging threshold is exactly 3 completed appointments

*For any* patient, after their N-th appointment is transitioned to `completed`, the patient's `is_chronic` flag must be `true` if and only if N ≥ 3. Specifically: patients with fewer than 3 completed appointments must have `is_chronic = false`, and patients with 3 or more must have `is_chronic = true`.

**Validates: Requirements 12.3**

---

### Property 31: Follow-up reminders are enqueued only within the 24-hour window

*For any* follow-up record, a BullMQ reminder job must be enqueued if and only if the `scheduled_date` is within 24 hours of the current time. Follow-ups with `scheduled_date` more than 24 hours away must not have a reminder job enqueued at creation time.

**Validates: Requirements 12.4**

---

### Property 32: Front Desk upcoming follow-ups count matches 7-day window

*For any* clinic with a known set of follow-up records, the `upcomingFollowups` value returned by the Front Desk endpoint must equal the exact count of `FOLLOW_UPS` records for that clinic where `scheduled_date` is between today (inclusive) and today + 7 days (inclusive) and `status = 'pending'`.

**Validates: Requirements 12.6, 8.1**

---

### Property 33: BullMQ appointment reminder job delay matches scheduled time

*For any* appointment created with a `scheduled_at` timestamp, the BullMQ job enqueued for the appointment reminder must have a delay (in milliseconds) equal to `(scheduled_at − 1 hour − job_enqueue_time)`, within a tolerance of ±1 second.

**Validates: Requirements 6.1, 6.7**

---

### Property 34: Template tenant isolation

*For any* doctor belonging to clinic A, all responses from the template list and template detail endpoints must only contain templates whose `clinic_id` equals clinic A's ID. Furthermore, any attempt to use a `templateId` that belongs to a different clinic during prescription creation must return HTTP 403.

**Validates: Requirements 13.2, 13.6**

---

### Property 35: Template pre-fill preserves medicines array

*For any* valid `templateId` provided during prescription creation, the resulting prescription's medicines array must be structurally equivalent to the referenced template's medicines array before any doctor overrides are applied — that is, every item's `name`, `dosage`, `frequency`, and `duration` fields must match the template exactly.

**Validates: Requirements 13.5**

---

### Property 36: Token assignment triggers a WhatsApp confirmation log entry

*For any* queue token assigned to a patient who has a non-null phone number, a corresponding WhatsApp log entry of type `token_confirmation` must be created with the patient's phone number as the recipient and the token number in the payload.

**Validates: Requirements 11.3**

---

### Property 37: Front Desk quick-add creates both patient and token atomically

*For any* valid quick-add request (patient name + phone), the operation must result in exactly one new Patient record and exactly one new QueueToken record, both associated with the same `clinic_id`, and both created within the same transaction — either both succeed or neither is persisted.

**Validates: Requirements 8.4, 15.4**

---

### Property 38: Front Desk waiting count equals queue waiting count

*For any* clinic queue state on a given date, the `queueWaiting` value returned by the Front Desk endpoint must equal the value returned by the Queue status endpoint for the same clinic and date.

**Validates: Requirements 8.1, 11.6**

### Property 39: Token assignment completes within 1 second

*For any* valid token assignment request, the Queue_Service must return the assigned token number within 1 second of receiving the request under normal load.

**Validates: Requirements 14.2**

---

### Property 40: Call-next completes within 1 second

*For any* valid call-next request where at least one token is waiting, the Front_Desk_Service must return the next patient's details within 1 second of receiving the request under normal load.

**Validates: Requirements 14.3**

---

### Property 41: Quick-add atomicity and speed

*For any* valid quick-add request (patient name + phone), the operation must result in exactly one new Patient record and exactly one new QueueToken record within the same transaction, and the entire operation must complete within 3 seconds.

**Validates: Requirements 14.1, 17.4 (Req 15.4 in previous numbering)**

---

### Property 42: Patient detail response includes last prescription

*For any* patient who has at least one prescription, the GET /patients/:id response must include a non-null `lastPrescription` field containing the most recently created prescription for that patient. For patients with no prescriptions, `lastPrescription` must be null.

**Validates: Requirements 17.2**

---

### Property 43: Prescription creation with follow-up date creates follow-up in same request

*For any* prescription created with a non-null `followUpDate`, the response must include both the created prescription and a confirmation that a FOLLOW_UPS record was created — no second request is required. The follow-up record must have `status = 'pending'` and `scheduled_date` equal to the provided `followUpDate`.

**Validates: Requirements 17.4**

### Property 44: WhatsApp messages include clinic name

*For any* outbound WhatsApp message of any type, the `payload` field in the corresponding `whatsapp_logs` record must contain a non-null `clinicName` field matching the sending clinic's name.

**Validates: Requirements 18.2, 18.3**

---

### Property 45: Queue resets to 1 each calendar day per clinic

*For any* clinic, the first token assigned on a new calendar day must have `token_number = 1`, regardless of how many tokens were assigned on the previous day.

**Validates: Requirements 18.4, 11.1**

---

## Error Handling

### HTTP Status Code Conventions

| Scenario | Status Code |
|---|---|
| Successful creation | 201 Created |
| Successful read/update | 200 OK |
| Validation failure (bad input format) | 400 Bad Request |
| Missing or invalid JWT | 401 Unauthorized |
| Insufficient role permissions | 403 Forbidden |
| Cross-tenant access attempt | 403 Forbidden (no 404 leak) |
| Resource not found (own clinic) | 404 Not Found |
| Duplicate resource (email, slug) | 409 Conflict |
| Invalid state transition | 422 Unprocessable Entity |
| Internal server error | 500 Internal Server Error |

### Error Response Shape

All error responses follow a consistent JSON shape:

```json
{
  "statusCode": 400,
  "message": "phone must be a valid E.164 phone number",
  "error": "Bad Request",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/clinic/me"
}
```

For validation errors with multiple fields, `message` is an array of strings.

### Domain-Specific Error Handling

**Authentication**
- Expired JWT: 401 with `"Token expired"` message. The client must re-authenticate.
- Invalid JWT signature: 401 with `"Invalid token"` message. No details about the signing key are exposed.
- Wrong role: 403 with `"Insufficient permissions"`. The required role is not disclosed.

**Tenant Isolation**
- Cross-clinic access: Always 403, never 404. This prevents an attacker from enumerating records in other clinics by probing for 404 vs 403 responses.

**Appointment Conflicts**
- Double-booking: 409 with `{ "message": "Doctor already has an appointment at this time", "conflictingAppointmentId": "<id>" }`.
- Invalid status transition: 422 with `{ "message": "Invalid status transition", "currentStatus": "cancelled", "validTransitions": [] }`.

**PDF Generation**
- Timeout (> 5 seconds): 504 Gateway Timeout with a descriptive message.
- Missing prescription: 404 (only if the prescription belongs to the requesting clinic; otherwise 403).

**WhatsApp (Mock Mode)**
- Log file write failure: Logged to application error log; does not fail the parent request (fire-and-forget).
- Phone number formatting failure: Log entry is created with `delivery_status = 'failed'` and an error note in the payload.

**Database**
- Connection failure: 503 Service Unavailable with a generic message. Database connection details are never exposed.
- Constraint violation (e.g., duplicate slug): Caught at the service layer and translated to a 409 response before reaching the client.

---

## Testing Strategy

### Overview

The testing strategy uses a dual approach: **property-based tests** for universal correctness properties and **example-based unit/integration tests** for specific scenarios, edge cases, and integration points.

### Property-Based Testing

**Library**: [`fast-check`](https://github.com/dubzzz/fast-check) (TypeScript/Node.js)

**Configuration**: Each property test runs a minimum of **100 iterations** with `fast-check`'s default shrinking enabled to find minimal failing examples.

**Tag format**: Each property test file includes a comment referencing the design property:
```typescript
// Feature: clinic-os, Property 7: Tenant isolation — all data reads and writes are scoped to clinic_id
```

**Properties to implement as PBT** (from the Correctness Properties section):

| Property | Test File | Generators Needed |
|---|---|---|
| P1: Signup atomicity | `auth.property.spec.ts` | `fc.record({ email: fc.emailAddress(), password: fc.string({ minLength: 8 }), clinicName: fc.string({ minLength: 2 }) })` |
| P2: JWT payload completeness | `auth.property.spec.ts` | Same as P1 |
| P3: Invalid JWT → 401 | `auth.property.spec.ts` | `fc.oneof(fc.string(), expiredJwtArb, tamperedJwtArb)` |
| P4: bcrypt cost factor | `auth.property.spec.ts` | `fc.string({ minLength: 8, maxLength: 72 })` |
| P5: Slug uniqueness | `clinic.property.spec.ts` | `fc.array(fc.string({ minLength: 2 }), { minLength: 2, maxLength: 10 })` |
| P6: Invalid phone → 400 | `validation.property.spec.ts` | `fc.string().filter(s => !isE164(s))` |
| P7: Tenant isolation | `tenancy.property.spec.ts` | Two clinic contexts + random resource IDs |
| P8: Visit history ordering | `patient.property.spec.ts` | `fc.array(appointmentArb, { minLength: 2 })` |
| P9: Initial status = scheduled | `appointment.property.spec.ts` | `appointmentInputArb` |
| P10: Invalid transitions → 422 | `appointment.property.spec.ts` | `fc.constantFrom(...invalidTransitionPairs)` |
| P11: Doctor double-booking → 409 | `appointment.property.spec.ts` | `overlappingSlotArb` |
| P12: Filter results match criteria | `appointment.property.spec.ts` | `fc.record({ status, doctorId, dateRange })` |
| P13: Medicines round-trip | `prescription.property.spec.ts` | `fc.array(medicineItemArb, { minLength: 1 })` |
| P14: PDF contains required fields | `prescription.property.spec.ts` | `prescriptionArb` |
| P15: WhatsApp log completeness | `whatsapp.property.spec.ts` | `messageAttemptArb` |
| P16: Appointment → reminder log | `whatsapp.property.spec.ts` | `appointmentInputArb` |
| P17: PDF → prescription link log | `whatsapp.property.spec.ts` | `prescriptionArb` |
| P18: Non-positive amount → 400 | `billing.property.spec.ts` | `fc.integer({ max: 0 })` |
| P19: Payment → invoice paid | `billing.property.spec.ts` | `paymentInputArb` |
| P20: Invoice field completeness | `billing.property.spec.ts` | `paymentInputArb` |
| P21: Front Desk clinic scoping | `front-desk.property.spec.ts` | Two clinic contexts + random data sets |
| P22: Booking page content | `booking.property.spec.ts` | `clinicConfigArb` |
| P23: Public booking → WhatsApp | `booking.property.spec.ts` | `bookingInputArb` |
| P24: updated_at advances on update | `audit.property.spec.ts` | Any entity + random update payload |
| P25: Token assignment sequential + complete | `queue.property.spec.ts` | `fc.array(walkinArb, { minLength: 0, maxLength: 50 })` |
| P26: Next token advances now-serving + sets called_at | `queue.property.spec.ts` | `queueStateArb` |
| P27: Waiting count = issued − called | `queue.property.spec.ts` | `queueStateArb` |
| P28: Token sequences independent per clinic | `queue.property.spec.ts` | Two clinic contexts + `fc.array(walkinArb)` |
| P29: Follow-up created from prescription | `followup.property.spec.ts` | `prescriptionWithFollowUpArb` |
| P30: Chronic tagging threshold ≥ 3 | `patient.property.spec.ts` | `fc.integer({ min: 0, max: 10 })` (completed appointment count) |
| P31: Reminder enqueued only within 24h | `followup.property.spec.ts` | `fc.date()` (follow-up dates spanning past/present/future) |
| P32: Front Desk upcoming follow-ups count | `front-desk.property.spec.ts` | `fc.array(followUpArb)` with known date distribution |
| P33: BullMQ job delay matches reminder timing | `whatsapp.property.spec.ts` | `fc.date()` (scheduled_at values) |
| P34: Template tenant isolation | `prescription.property.spec.ts` | `templateArb` (two clinic contexts + random template IDs) |
| P35: Template pre-fill preserves medicines array | `prescription.property.spec.ts` | `fc.record({ templateId: fc.uuid(), medicines: fc.array(medicineItemArb) })` |
| P36: Token assignment → WhatsApp confirmation log | `queue.property.spec.ts` | `walkinArb` (with non-null phone) |
| P37: Quick-add atomicity (patient + token) | `front-desk.property.spec.ts` | `fc.record({ patientName: fc.string(), phone: e164Arb })` |
| P38: Front Desk waiting count = queue waiting count | `front-desk.property.spec.ts` | `queueStateArb` |

### Example-Based Unit Tests

Focus on specific scenarios not covered by property tests:

- **Auth**: Staff user gets 403 on owner-only endpoints (Req 1.4)
- **Clinic**: Owner can update all allowed fields (Req 2.3)
- **Patient**: Create patient with all fields, read back (Req 3.1, 3.3)
- **Appointment**: Valid status transitions succeed (Req 4.3)
- **Prescription**: Doctor role can create prescription (Req 5.1)
- **Prescription PDF**: Response is binary PDF within 5 seconds (Req 5.4)
- **WhatsApp**: Delivery failure sets status to `failed`, no retry (Req 6.5)
- **Front Desk**: Response time < 2 seconds (Req 8.2)
- **Front Desk**: Returns zero counts when clinic has no appointments or queue tokens (Req 8.5)
- **Queue**: Calling next token on an empty queue returns 404 (Req 11.4)
- **Queue**: Waiting time returns 0 for a token called immediately (Req 11.7)
- **Queue**: Token assignment sends WhatsApp confirmation when phone is provided (Req 11.3)
- **Follow-up**: Prescription without follow_up_date does not create a FOLLOW_UPS record (Req 12.1)
- **Follow-up**: Completing a follow-up sets status to `completed` (Req 12.2)
- **Follow-up**: follow_up_reminder WhatsApp log entry has correct message_type (Req 12.5)
- **Prescription Templates**: Doctor can create a template from an existing prescription (Req 13.7) *(Phase 2)*
- **Prescription Templates**: Copy from last visit pre-fills medicines correctly (Req 5.8)

### Smoke Tests

One-time setup and configuration checks:

- Database schema has `clinic_id` FK on all required tables (Req 2.5, 10.1)
- All primary keys are UUID type (Req 10.3)
- Public booking page accessible without auth (Req 9.1) *(Phase 2)*
- WhatsApp mock mode writes to log file, no external API call (Req 6.6)
- Redis connection is available and BullMQ queues are registered (Req 6.8)
- S3/MinIO storage bucket is accessible and writable (PDF storage)
- Front Desk endpoint returns within 2 seconds on an empty clinic (Req 8.2)

### Integration Tests

End-to-end flows tested against a real (test) database:

- **Primary flow (Phase 1 MVP)**: Walk-in arrival → token assignment → WhatsApp token confirmation → staff calls next → doctor creates prescription → PDF generated → WhatsApp prescription link sent → follow-up scheduled → WhatsApp reminder enqueued
- Full signup → clinic setup → patient creation → appointment booking → prescription → PDF download → WhatsApp log verification
- Public booking flow: slug lookup → slot display → booking submission → appointment created → WhatsApp confirmation *(Phase 2)*
- Billing flow: appointment → payment → invoice status update *(Phase 2)*
- Queue flow: walk-in arrival → token assignment → WhatsApp confirmation → staff calls next → token marked called → queue status reflects change
- Follow-up flow: prescription with follow_up_date → FOLLOW_UPS record created → BullMQ job enqueued → reminder sent → log entry created
- Chronic tagging flow: patient completes 3rd appointment → `is_chronic` flag set to `true`
- Template flow: create template → create prescription with templateId → verify medicines pre-filled (Req 13.1, 13.5) *(Phase 2)*
- Front Desk quick-add flow: POST /front-desk/quick-add → patient created + token assigned atomically → WhatsApp confirmation sent

### Test Infrastructure

```
test/
├── unit/
│   ├── auth.property.spec.ts
│   ├── clinic.property.spec.ts
│   ├── patient.property.spec.ts
│   ├── appointment.property.spec.ts
│   ├── prescription.property.spec.ts
│   ├── billing.property.spec.ts          ← Phase 2
│   ├── front-desk.property.spec.ts       ← P21, P32, P37, P38
│   ├── whatsapp.property.spec.ts
│   ├── booking.property.spec.ts          ← Phase 2
│   ├── tenancy.property.spec.ts
│   ├── audit.property.spec.ts
│   ├── validation.property.spec.ts
│   ├── queue.property.spec.ts            ← P25–P28, P36
│   └── followup.property.spec.ts         ← P29–P31
├── integration/
│   ├── auth.integration.spec.ts
│   ├── primary-flow.integration.spec.ts  ← walk-in → token → prescription → follow-up
│   ├── booking-flow.integration.spec.ts  ← Phase 2
│   ├── billing-flow.integration.spec.ts  ← Phase 2
│   ├── queue-flow.integration.spec.ts
│   ├── front-desk-flow.integration.spec.ts
│   └── followup-flow.integration.spec.ts
└── smoke/
    ├── schema.smoke.spec.ts
    ├── whatsapp-mock.smoke.spec.ts
    ├── redis-bullmq.smoke.spec.ts
    └── storage.smoke.spec.ts
```

**Test database**: A separate PostgreSQL database (`clinic_os_test`) is used for integration tests. It is reset between test runs using TypeORM migrations.

**Mocking strategy for PBT**: All external I/O (database, file system, WhatsApp provider) is mocked in unit/property tests. Integration tests use a real test database but mock the WhatsApp provider.
