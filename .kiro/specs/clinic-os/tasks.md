# Implementation Plan: Clinic OS — MVP Phase 1

## Overview

Build the Clinic OS MVP as a NestJS monolith with PostgreSQL, Redis, and Docker Compose. The implementation follows the patient flow axis: project setup → auth → clinic → patient → queue → front desk → appointments → prescriptions → WhatsApp → follow-up → property-based tests → integration tests.

Phase 2 items (billing, public booking page, prescription templates, reports) are explicitly excluded from this task list.

---

## Tasks

- [x] 1. Project setup — NestJS monolith, PostgreSQL, Redis, Docker Compose, TypeORM migrations
  - Scaffold a new NestJS project with `@nestjs/cli`; configure TypeScript strict mode
  - Add dependencies: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt`, `class-validator`, `class-transformer`, `pdfkit`, `@aws-sdk/client-s3`, `bullmq`, `@nestjs/bull`, `ioredis`, `uuid`
  - Add dev dependencies: `jest`, `@nestjs/testing`, `supertest`, `fast-check`, `ts-jest`
  - Create `docker-compose.yml` with services: `api` (NestJS), `postgres` (PostgreSQL 15), `redis` (Redis 7), `minio` (MinIO for local S3)
  - Create `.env.example` with all required environment variables: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PDF_STORAGE_BUCKET`, `WHATSAPP_MODE`, `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`
  - Create TypeORM migration infrastructure: `ormconfig.ts`, `src/database/migrations/` directory, npm scripts for `migration:generate`, `migration:run`, `migration:revert`
  - Write the initial migration creating all Phase 1 tables: `clinics`, `users`, `patients`, `appointments`, `prescriptions`, `queue_tokens`, `follow_ups`, `whatsapp_logs` — each with UUID PK, `clinic_id` FK (where applicable), `created_at`, `updated_at`
  - Add all performance indexes from the design: `idx_users_clinic_id`, `idx_patients_clinic_id`, `idx_patients_phone`, `idx_appointments_clinic_date`, `idx_appointments_doctor`, `idx_prescriptions_clinic`, `idx_whatsapp_logs_clinic`, `idx_queue_tokens_clinic_date`, `idx_follow_ups_clinic_date`, `idx_follow_ups_patient`
  - Create `src/common/guards/clinic-scope.guard.ts` — a global guard that injects `clinicId` from the JWT payload into every request context
  - Create `src/common/decorators/clinic-id.decorator.ts` to extract `clinicId` from the request context
  - Create a shared error response interceptor that formats all errors to the standard shape: `{ statusCode, message, error, timestamp, path }`
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 14.4, 14.5_

- [x] 2. Auth module — signup, login, JWT, ClinicScopeGuard
  - Create `src/auth/auth.module.ts`, `auth.controller.ts`, `auth.service.ts`
  - Implement `POST /auth/signup`: validate `{ email, password, clinicName }`, create clinic record and user record in a single database transaction, return `{ accessToken, user: { id, email, role, clinicId } }`
  - Implement `POST /auth/login`: validate credentials, return signed JWT with payload `{ sub, clinicId, role }` and 24-hour expiry
  - Hash passwords with bcrypt at cost factor 10 minimum
  - Return HTTP 409 when email already exists; return HTTP 401 for invalid credentials
  - Configure `JwtStrategy` and `JwtAuthGuard`; apply `JwtAuthGuard` globally; apply `ClinicScopeGuard` globally after JWT validation
  - Auto-create clinic with default working hours (9am–6pm Mon–Sat) during signup
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.2, 15.6_

  - [ ]* 2.1 Write property tests for auth (P1–P4)
    - **Property 1: Signup atomicity — user and clinic are created together**
    - **Validates: Requirements 1.1**
    - **Property 2: JWT payload completeness**
    - **Validates: Requirements 1.2**
    - **Property 3: Invalid JWT always returns 401**
    - **Validates: Requirements 1.3**
    - **Property 4: Password storage uses bcrypt with sufficient cost**
    - **Validates: Requirements 1.5**
    - Test file: `src/auth/auth.property.spec.ts`

- [x] 3. Clinic module — auto-slug, default config, PATCH /clinic/me
  - Create `src/clinic/clinic.module.ts`, `clinic.controller.ts`, `clinic.service.ts`, `clinic.entity.ts`
  - Implement `GET /clinic/me`: return the authenticated user's clinic record as `ClinicDto`
  - Implement `PATCH /clinic/me`: allow owner to update `name`, `address`, `phone`, `logoUrl`, `workingHours`; validate phone against E.164 regex `^\+[1-9]\d{7,14}$`; return HTTP 400 on invalid phone
  - Implement slug generation: lowercase name → replace spaces with hyphens → strip non-alphanumeric → check uniqueness → append `-2`, `-3`, etc. on collision
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ]* 3.1 Write property tests for clinic (P5–P6)
    - **Property 5: Slug uniqueness across all clinic names**
    - **Validates: Requirements 2.1, 2.6**
    - **Property 6: Invalid phone numbers are rejected**
    - **Validates: Requirements 2.4, 3.7**
    - Test file: `src/clinic/clinic.property.spec.ts`

- [x] 4. Patient module — CRUD, search, visit history, lastPrescription in GET /patients/:id
  - Create `src/patient/patient.module.ts`, `patient.controller.ts`, `patient.service.ts`, `patient.entity.ts`
  - Implement `POST /patients`: create patient with `full_name`, `age`, `phone`, `gender`, `medical_history`; associate with `clinic_id` from JWT; validate phone E.164 if provided; return HTTP 400 on invalid phone
  - Implement `GET /patients?search=&page=&limit=`: return paginated list scoped to `clinic_id`; support search by `full_name` (ILIKE) and `phone`
  - Implement `GET /patients/:id`: return patient record including `lastPrescription` (most recent by `created_at`, or `null`); return HTTP 403 if `clinic_id` mismatch
  - Implement `PATCH /patients/:id`: update any patient field; enforce `clinic_id` scoping
  - Implement `GET /patients/:id/history`: return chronological list of all appointments and prescriptions for the patient, sorted ascending by `scheduled_at` / `created_at`
  - Implement `refreshChronicTag(patientId)` method: count completed appointments; set `is_chronic = true` if count ≥ 3
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 12.3, 17.2_

  - [ ]* 4.1 Write property tests for patient (P7, P8, P30, P42)
    - **Property 7: Tenant isolation — all data reads and writes are scoped to clinic_id**
    - **Validates: Requirements 3.2, 3.4, 3.5, 10.2, 10.5**
    - **Property 8: Patient visit history is chronologically ordered**
    - **Validates: Requirements 3.6**
    - **Property 30: Chronic patient tagging threshold is exactly 3 completed appointments**
    - **Validates: Requirements 12.3**
    - **Property 42: Patient detail response includes last prescription**
    - **Validates: Requirements 17.2**
    - Test file: `src/patient/patient.property.spec.ts`

- [x] 5. Queue module — token assignment < 1s, call-next < 1s, queue status, waiting time
  - Create `src/queue/queue.module.ts`, `queue.controller.ts`, `queue.service.ts`, `queue-token.entity.ts`
  - Implement `POST /queue/tokens`: atomically assign next sequential token for `(clinic_id, CURRENT_DATE)` using `SELECT ... FOR UPDATE` inside a transaction; record `patient_name`, `phone`, `token_number`, `clinic_id`, `queue_date`, `issued_at`; return `{ tokenNumber, queueDate, issuedAt, waitingPosition }`; must complete within 1 second
  - Implement `GET /queue/status`: return `{ nowServing, waiting, queueDate }` where `nowServing = MAX(token_number) WHERE called_at IS NOT NULL` (or 0) and `waiting = COUNT(*) WHERE called_at IS NULL`
  - Implement `POST /queue/next`: advance queue by setting `called_at = NOW()` on the lowest uncalled token; return `{ tokenNumber, patientName, phone, calledAt }`; return HTTP 404 if no tokens waiting; must complete within 1 second
  - Implement `GET /queue/tokens/:tokenNumber/waiting-time`: return `{ tokenNumber, issuedAt, waitingMinutes }` where `waitingMinutes = EXTRACT(EPOCH FROM (NOW() - issued_at)) / 60`
  - After token assignment, call `WhatsAppService.sendTokenConfirmation(token)` if phone is provided (fire-and-forget)
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 14.2, 14.3, 18.4_

  - [ ]* 5.1 Write property tests for queue (P25–P28, P36, P39–P40, P45)
    - **Property 25: Token assignment is sequential and complete per clinic per day**
    - **Validates: Requirements 11.1, 11.2**
    - **Property 26: Calling the next token advances now-serving and records called_at**
    - **Validates: Requirements 11.3, 11.4**
    - **Property 27: Queue waiting count equals issued minus called**
    - **Validates: Requirements 11.5**
    - **Property 28: Token sequences are independent per clinic**
    - **Validates: Requirements 11.7**
    - **Property 36: Token assignment triggers a WhatsApp confirmation log entry**
    - **Validates: Requirements 11.3**
    - **Property 39: Token assignment completes within 1 second**
    - **Validates: Requirements 14.2**
    - **Property 40: Call-next completes within 1 second**
    - **Validates: Requirements 14.3**
    - **Property 45: Queue resets to 1 each calendar day per clinic**
    - **Validates: Requirements 18.4, 11.1**
    - Test file: `src/queue/queue.property.spec.ts`

- [x] 6. Front Desk module — GET /front-desk, POST /front-desk/queue/next, POST /front-desk/quick-add < 3s, polling/SSE
  - Create `src/front-desk/front-desk.module.ts`, `front-desk.controller.ts`, `front-desk.service.ts`
  - Implement `GET /front-desk`: aggregate and return `{ queueNowServing, queueWaiting, upcomingFollowups, todayAppointmentsList }` scoped to `clinic_id`; `todayAppointmentsList` sorted by `scheduled_at ASC`; return zeros (not errors) when no data exists; must complete within 2 seconds
  - Implement `POST /front-desk/queue/next`: delegate to `QueueService.callNext(clinicId)`; return `{ tokenNumber, patientName, phone, calledAt }`; return HTTP 404 if no patients waiting; must complete within 1 second
  - Implement `POST /front-desk/quick-add`: accept `{ patientName, phone, gender?, age? }`; create Patient record and assign QueueToken in a single database transaction; enqueue WhatsApp token confirmation (fire-and-forget); return `{ patient: PatientDto, token: QueueTokenDto }`; must complete within 3 seconds
  - Add SSE endpoint `GET /front-desk/events` (or configure polling interval guidance) so queue state changes propagate to all active sessions within 3 seconds
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 14.1, 14.3, 15.1, 15.2, 15.3, 15.4, 15.5, 16.1, 16.2, 16.3, 16.5, 16.6, 16.7, 16.8_

  - [ ]* 6.1 Write property tests for front desk (P21, P32, P37–P38, P41)
    - **Property 21: Front Desk metrics reflect only the requesting clinic's data**
    - **Validates: Requirements 8.1, 8.3**
    - **Property 32: Front Desk upcoming follow-ups count matches 7-day window**
    - **Validates: Requirements 12.6, 8.1**
    - **Property 37: Front Desk quick-add creates both patient and token atomically**
    - **Validates: Requirements 8.4, 15.4**
    - **Property 38: Front Desk waiting count equals queue waiting count**
    - **Validates: Requirements 8.1, 11.6**
    - **Property 41: Quick-add atomicity and speed**
    - **Validates: Requirements 14.1**
    - Test file: `src/front-desk/front-desk.property.spec.ts`

- [x] 7. Checkpoint — ensure all tests pass up to this point
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Appointment module — lifecycle, conflict detection, status state machine
  - Create `src/appointment/appointment.module.ts`, `appointment.controller.ts`, `appointment.service.ts`, `appointment.entity.ts`
  - Implement `POST /appointments`: create appointment with `patient_id`, `doctor_id`, `scheduled_at`, `notes?`; set initial status to `scheduled`; detect overlapping slots for the same doctor within the same clinic (query `WHERE doctor_id = $1 AND clinic_id = $2 AND scheduled_at overlaps`); return HTTP 409 on conflict with `{ message, conflictingAppointmentId }`
  - Implement `GET /appointments?from=&to=&status=&doctorId=`: return appointments filtered by `clinic_id` and any provided query params; results must satisfy all applied filter conditions
  - Implement `GET /appointments/:id`: return appointment scoped to `clinic_id`
  - Implement `PATCH /appointments/:id/status`: enforce state machine (`scheduled → completed`, `scheduled → cancelled` only); return HTTP 422 with `{ validTransitions }` on invalid transition; after transitioning to `completed`, call `PatientService.refreshChronicTag(patientId)`
  - On appointment creation, enqueue BullMQ job on `whatsapp:appointment-reminders` queue with delay = `(scheduled_at − 1 hour − now)` ms
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 12.3_

  - [ ]* 8.1 Write property tests for appointments (P9–P12, P16, P33)
    - **Property 9: New appointments always start in `scheduled` status**
    - **Validates: Requirements 4.2**
    - **Property 10: Invalid appointment status transitions return 422**
    - **Validates: Requirements 4.4**
    - **Property 11: Doctor double-booking is rejected with 409**
    - **Validates: Requirements 4.6**
    - **Property 12: Appointment filter results always match the applied filter criteria**
    - **Validates: Requirements 4.7**
    - **Property 16: Appointment creation triggers a WhatsApp reminder log entry**
    - **Validates: Requirements 6.1**
    - **Property 33: BullMQ appointment reminder job delay matches scheduled time**
    - **Validates: Requirements 6.1**
    - Test file: `src/appointment/appointment.property.spec.ts`

- [x] 9. Prescription module — creation, copy-from-last-visit, PDF generation, S3 storage, follow-up date in same request
  - Create `src/prescription/prescription.module.ts`, `prescription.controller.ts`, `prescription.service.ts`, `prescription.entity.ts`
  - Implement `POST /prescriptions`: accept `{ appointmentId, clinicalNotes?, medicines: MedicineItem[], copyFromPrescriptionId?, followUpDate? }`; associate with `clinic_id` and `patient_id` from the appointment; store `medicines` as JSONB; if `copyFromPrescriptionId` is provided, copy the medicines array from that prescription (validate same clinic); if `followUpDate` is provided, call `FollowUpService.create(...)` in the same request and return both prescription and follow-up confirmation
  - Implement `GET /prescriptions/:id/pdf`: generate PDF using `pdfkit` containing clinic name, doctor name, patient name, date, clinical notes, and medicines table; upload to S3/MinIO via `StorageProvider`; store `pdf_url` on the prescription record; return binary PDF response; enforce 5-second timeout returning HTTP 504 on breach; return HTTP 403 if `clinic_id` mismatch
  - Create `StorageProvider` interface with `upload(key, buffer, contentType)` and `getSignedUrl(key, expiresInSeconds)` methods; implement `MinioStorageProvider` for local dev and `S3StorageProvider` for production; PDF key format: `prescriptions/{clinic_id}/{prescription_id}.pdf`
  - After PDF generation, call `WhatsAppService.sendPrescriptionLink(prescription, pdfUrl)` (fire-and-forget)
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.2, 12.1, 17.1, 17.2, 17.3, 17.4, 17.5_

  - [ ]* 9.1 Write property tests for prescriptions (P13–P14, P17, P29, P43)
    - **Property 13: Medicines array round-trip serialization**
    - **Validates: Requirements 5.6, 5.7**
    - **Property 14: Generated PDF contains all required prescription fields**
    - **Validates: Requirements 5.3**
    - **Property 17: Prescription PDF generation triggers a WhatsApp message log entry**
    - **Validates: Requirements 6.2**
    - **Property 29: Follow-up record is created when prescription includes a follow-up date**
    - **Validates: Requirements 12.1, 12.2**
    - **Property 43: Prescription creation with follow-up date creates follow-up in same request**
    - **Validates: Requirements 17.4**
    - Test file: `src/prescription/prescription.property.spec.ts`

- [x] 10. WhatsApp module — mock mode, BullMQ jobs, all 4 message types
  - Create `src/whatsapp/whatsapp.module.ts`, `whatsapp.service.ts`, `whatsapp-log.entity.ts`
  - Define `WhatsAppProvider` interface with methods: `sendTokenConfirmation`, `sendAppointmentReminder`, `sendPrescriptionLink`, `sendFollowUpReminder`
  - Implement `MockWhatsAppProvider`: when `WHATSAPP_MODE=mock`, write message payloads as newline-delimited JSON to `./logs/whatsapp.log`; every message payload must include `clinicName`
  - Implement `logMessage(entry: MessageLogEntry)`: insert a row into `whatsapp_logs` with `recipient_phone` (E.164 formatted), `message_type`, `payload` (including `clinicName`), `delivery_status`, `sent_at`; on delivery failure set `delivery_status = 'failed'`, do not retry
  - Format all phone numbers to E.164 before delivery; if formatting fails, create log entry with `delivery_status = 'failed'`
  - Register BullMQ workers for `whatsapp:appointment-reminders` and `whatsapp:followup-reminders` queues; workers invoke the appropriate `WhatsAppProvider` method and call `logMessage`
  - Support all 4 message types: `token_confirmation`, `appointment_reminder`, `prescription_link`, `follow_up_reminder`
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 11.3, 18.2, 18.3_

  - [ ]* 10.1 Write property tests for WhatsApp (P15, P44)
    - **Property 15: WhatsApp log entries are complete and phone numbers are E.164-formatted**
    - **Validates: Requirements 6.3, 6.6**
    - **Property 44: WhatsApp messages include clinic name**
    - **Validates: Requirements 18.2, 18.3**
    - Test file: `src/whatsapp/whatsapp.property.spec.ts`

- [x] 11. Follow-up module — FOLLOW_UPS record, BullMQ reminder, chronic patient tagging
  - Create `src/follow-up/follow-up.module.ts`, `follow-up.controller.ts`, `follow-up.service.ts`, `follow-up.entity.ts`
  - Implement `FollowUpService.create({ patientId, clinicId, prescriptionId, followUpDate })`: insert `FOLLOW_UPS` record with `status = 'pending'`; enqueue BullMQ job on `whatsapp:followup-reminders` with delay = `(follow_up_date − 24h − now)` ms only if the follow-up date is within 24 hours; if more than 24 hours away, do not enqueue at creation time (a separate daily scan or the BullMQ delayed job handles it)
  - Implement `GET /followups?status=&from=&to=`: return follow-ups scoped to `clinic_id`
  - Implement `PATCH /followups/:id/complete`: set `status = 'completed'`
  - Implement `GET /followups/upcoming`: return `{ count, followups }` for follow-ups with `scheduled_date` between today and today + 7 days (inclusive) and `status = 'pending'`
  - BullMQ worker for `whatsapp:followup-reminders`: call `WhatsAppService.sendFollowUpReminder(followUp)` and log with `message_type = 'follow_up_reminder'`
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 18.1, 18.3, 18.4_

  - [ ]* 11.1 Write property tests for follow-up (P31)
    - **Property 31: Follow-up reminders are enqueued only within the 24-hour window**
    - **Validates: Requirements 12.4**
    - Test file: `src/follow-up/follow-up.property.spec.ts`

- [x] 12. Checkpoint — ensure all module tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Cross-cutting property-based tests (P7, P24)
  - [x] 13.1 Write property test for tenant isolation (P7)
    - **Property 7: Tenant isolation — all data reads and writes are scoped to clinic_id**
    - **Validates: Requirements 3.2, 3.4, 3.5, 4.5, 5.2, 5.5, 8.1, 10.2, 10.5**
    - Test file: `src/common/tenancy.property.spec.ts`
    - Use two clinic contexts with random resource IDs; assert every list/detail endpoint returns only records matching the requesting clinic's `clinic_id`; assert cross-clinic access returns HTTP 403

  - [ ]* 13.2 Write property test for updated_at advancement (P24)
    - **Property 24: Record updates always advance `updated_at`**
    - **Validates: Requirements 10.4**
    - Test file: `src/common/audit.property.spec.ts`

  - [ ]* 13.3 Write property test for validation (P6 cross-module)
    - **Property 6: Invalid phone numbers are rejected (clinic + patient endpoints)**
    - **Validates: Requirements 2.4, 3.7**
    - Test file: `src/common/validation.property.spec.ts`

- [x] 14. Integration tests — primary flow: walk-in → token → prescription → follow-up
  - Create `test/integration/primary-flow.spec.ts`
  - Test the complete daily loop end-to-end using a real test database (or in-memory SQLite for CI):
    1. Sign up → clinic auto-created with defaults
    2. `POST /front-desk/quick-add` → patient created + token assigned atomically
    3. `GET /front-desk` → verify `queueWaiting = 1`, `queueNowServing = 0`
    4. `POST /front-desk/queue/next` → token called, `calledAt` set
    5. `POST /appointments` → appointment created with `status = scheduled`
    6. `PATCH /appointments/:id/status` → transition to `completed`
    7. `POST /prescriptions` with `followUpDate` → prescription created + follow-up record created in same request
    8. `GET /prescriptions/:id/pdf` → PDF returned within 5 seconds; WhatsApp log entry created with `message_type = prescription_link`
    9. `GET /patients/:id` → `lastPrescription` is non-null and matches the created prescription
    10. `GET /followups/upcoming` → follow-up appears in the 7-day window
    11. `GET /front-desk` → `upcomingFollowups` count reflects the new follow-up
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 17.4, 18.1_

  - [ ]* 14.1 Write unit tests for edge cases not covered by property tests
    - Auth: staff user gets HTTP 403 on owner-only endpoints (Req 1.4)
    - Front Desk: returns zero counts when clinic has no appointments or queue tokens (Req 8.5)
    - Queue: calling next on empty queue returns HTTP 404 (Req 11.4)
    - Queue: waiting time returns 0 for a token called immediately (Req 11.7)
    - Follow-up: prescription without `follow_up_date` does not create a FOLLOW_UPS record (Req 12.1)
    - WhatsApp: delivery failure sets `delivery_status = 'failed'`, no retry (Req 6.5)
    - Prescription: copy-from-last-visit pre-fills medicines correctly (Req 5.8)

- [x] 15. Final checkpoint — all tests pass, system ready for first clinic
  - Ensure all tests pass, ask the user if questions arise.
  - Verify Docker Compose stack starts cleanly: `docker compose up` brings up all services
  - Verify migrations run successfully against the Postgres container
  - Verify mock WhatsApp log file is created at `./logs/whatsapp.log` on first message send

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Property tests use `fast-check` with a minimum of 100 iterations per property
- Phase 2 items (billing, public booking page, prescription templates, reports) are not included
- The `ClinicScopeGuard` must be wired globally before any module-level work begins — it is the foundation of tenant isolation
- BullMQ workers should be registered in the `WhatsApp` and `FollowUp` modules, not as standalone processes
- The `StorageProvider` abstraction must be in place before prescription PDF work begins so local dev uses MinIO without code changes
