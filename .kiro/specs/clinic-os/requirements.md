# Requirements Document

## Introduction

Clinic OS is a **Clinic Flow Engine** — a multi-tenant SaaS platform for small clinics, independent doctors, and diagnostic labs in India. Where competitors optimize data management, Clinic OS optimizes **time and flow**. The system is designed as a Clinic Control System: every patient touchpoint from arrival to follow-up is orchestrated through a single, mobile-first interface.

The primary entry point is the **Front Desk** — not a dashboard. The first screen a receptionist sees shows the live queue, today's patients, and a single button to add a walk-in patient. The core patient flow is: Patient Arrives → Token Assigned → Waits in Queue → Doctor Sees → Prescription Created → WhatsApp Sent → Follow-up Scheduled → Reminder Sent.

**WhatsApp is the communication backbone**, not a feature. Every patient touchpoint — booking confirmation, appointment reminder, prescription link, follow-up reminder — is delivered via WhatsApp.

**Phased Scope:**
- **Phase 1 (MVP):** Patient management, token/queue system, appointment scheduling, simple prescriptions, WhatsApp reminders, follow-up engine, Front Desk view
- **Phase 2:** Billing, public booking page, prescription templates, reports
- **Phase 3:** AI, voice, automation

Each clinic gets an isolated data environment. Any clinic can onboard in under 10 minutes, and a new receptionist can learn the system in ≤ 10 minutes — zero formal training required.

## Glossary

- **Platform**: The Clinic OS SaaS application as a whole
- **Clinic**: A registered tenant on the Platform, representing a medical practice or lab
- **Owner**: A user with the `owner` role who created and administers a Clinic
- **Doctor**: A user with the `doctor` role who can manage patients, appointments, and prescriptions within a Clinic
- **Staff**: A user with the `staff` role who can manage patients and appointments within a Clinic
- **Patient**: A person registered under a Clinic for medical care
- **Appointment**: A scheduled visit between a Patient and a Doctor at a Clinic
- **Prescription**: A medical record created by a Doctor for a Patient during or after an Appointment
- **Invoice**: A billing record associated with an Appointment or Prescription
- **Booking_Page**: A public-facing web page at `/clinic/:slug` that allows unauthenticated users to book Appointments
- **WhatsApp_Service**: The communication backbone responsible for sending WhatsApp messages to Patients at every touchpoint of the patient flow
- **Auth_Service**: The service responsible for authentication and authorization
- **Clinic_Service**: The service responsible for Clinic onboarding and configuration
- **Patient_Service**: The service responsible for Patient record management
- **Appointment_Service**: The service responsible for Appointment lifecycle management
- **Prescription_Service**: The service responsible for Prescription creation and PDF generation
- **Billing_Service**: The service responsible for recording payments and generating Invoices *(Phase 2)*
- **Front_Desk_Service**: The service responsible for aggregating and serving the Front Desk view — the primary operational screen showing live queue status, today's patients, and quick actions
- **Queue_Service**: The service responsible for walk-in token assignment, queue advancement, and queue status
- **Follow_Up_Service**: The service responsible for scheduling follow-up visits and triggering WhatsApp reminders
- **JWT**: JSON Web Token used for stateless authentication
- **slug**: A URL-safe, human-readable unique identifier for a Clinic's public Booking_Page
- **Token**: A sequential number assigned to a walk-in Patient representing their position in the day's queue

---

## Requirements

### Requirement 1: User Authentication

**User Story:** As a clinic owner or staff member, I want to sign up and log in securely, so that I can access my clinic's data without unauthorized users gaining entry.

#### Acceptance Criteria

1. WHEN a new user submits a valid email, password, and clinic name during signup, THE Auth_Service SHALL create a new user account with the `owner` role and a new Clinic record in a single atomic operation.
2. WHEN a user submits valid credentials during login, THE Auth_Service SHALL return a signed JWT with a 24-hour expiry containing the user's ID, clinic_id, and role.
3. WHEN a request is received with an expired or invalid JWT, THE Auth_Service SHALL return an HTTP 401 response.
4. WHEN a user with the `staff` role attempts to access an owner-only endpoint, THE Auth_Service SHALL return an HTTP 403 response.
5. THE Auth_Service SHALL store passwords as bcrypt hashes with a minimum cost factor of 10.
6. WHEN a user submits a signup request with an email that already exists, THE Auth_Service SHALL return an HTTP 409 response with a descriptive error message.

---

### Requirement 2: Clinic Onboarding

**User Story:** As a clinic owner, I want to set up my clinic profile in under 10 minutes, so that I can start using the platform immediately without complex configuration.

#### Acceptance Criteria

1. WHEN a new Clinic is created, THE Clinic_Service SHALL auto-generate a unique slug derived from the clinic name.
2. WHEN a new Clinic is created, THE Clinic_Service SHALL auto-create a default configuration record containing clinic name, address, phone, and working hours fields.
3. THE Clinic_Service SHALL allow the Owner to update clinic name, address, phone number, logo URL, and working hours.
4. WHEN an Owner submits a clinic update with a phone number not matching the E.164 format, THE Clinic_Service SHALL return an HTTP 400 response with a descriptive validation error.
5. THE Platform SHALL ensure every database record associated with a Clinic includes a `clinic_id` foreign key referencing the Clinics table.
6. WHEN two Clinics are created with names that would produce the same slug, THE Clinic_Service SHALL append a numeric suffix to ensure slug uniqueness.

---

### Requirement 3: Patient Management

**User Story:** As a doctor or staff member, I want to add and manage patient records, so that I can maintain accurate medical histories for every patient.

#### Acceptance Criteria

1. THE Patient_Service SHALL allow authorized users to create a Patient record containing: full name, age, phone number, gender, and optional medical history notes.
2. WHEN a Patient record is created, THE Patient_Service SHALL associate it with the requesting user's clinic_id.
3. THE Patient_Service SHALL allow authorized users to update any field of a Patient record belonging to their Clinic.
4. WHEN a user requests a Patient record belonging to a different Clinic, THE Patient_Service SHALL return an HTTP 403 response.
5. THE Patient_Service SHALL return a paginated list of Patients filtered by the requesting user's clinic_id, supporting search by name and phone number.
6. THE Patient_Service SHALL return a chronological visit history for a Patient, including all Appointments and Prescriptions linked to that Patient.
7. WHEN a Patient record is created with a phone number not matching the E.164 format, THE Patient_Service SHALL return an HTTP 400 response.

---

### Requirement 4: Appointment System

**User Story:** As a doctor or staff member, I want to book and manage appointments, so that I can organize the clinic's daily schedule efficiently.

#### Acceptance Criteria

1. THE Appointment_Service SHALL allow authorized users to create an Appointment with: patient_id, doctor_id, scheduled datetime, and optional notes.
2. WHEN an Appointment is created, THE Appointment_Service SHALL set its initial status to `scheduled`.
3. THE Appointment_Service SHALL allow authorized users to transition an Appointment status from `scheduled` to `completed` or `cancelled`.
4. IF an Appointment status transition is requested that is not permitted (e.g., `cancelled` to `completed`), THEN THE Appointment_Service SHALL return an HTTP 422 response with the list of valid transitions.
5. THE Appointment_Service SHALL return all Appointments for a given date range filtered by the requesting user's clinic_id.
6. WHEN two Appointments for the same Doctor are created with overlapping time slots within the same Clinic, THE Appointment_Service SHALL return an HTTP 409 response.
7. THE Appointment_Service SHALL support filtering Appointments by status, doctor_id, and date.

---

### Requirement 5: Prescription System

**User Story:** As a doctor, I want to create prescriptions and generate downloadable PDFs, so that patients have a portable record of their treatment.

#### Acceptance Criteria

1. THE Prescription_Service SHALL allow a user with the `doctor` role to create a Prescription linked to an Appointment, containing: clinical notes and a medicines array (each item having name, dosage, frequency, and duration).
2. WHEN a Prescription is created, THE Prescription_Service SHALL associate it with the requesting user's clinic_id and the Appointment's patient_id.
3. THE Prescription_Service SHALL generate a PDF document for a Prescription containing: clinic name, doctor name, patient name, date, clinical notes, and the medicines list.
4. WHEN a PDF generation request is received for a valid Prescription ID belonging to the requesting user's Clinic, THE Prescription_Service SHALL return the PDF as a downloadable binary response within 5 seconds.
5. IF a PDF generation request is received for a Prescription ID not belonging to the requesting user's Clinic, THEN THE Prescription_Service SHALL return an HTTP 403 response.
6. THE Prescription_Service SHALL store the medicines field as a JSON array in the database.
7. FOR ALL valid Prescription records, serializing the medicines array to JSON and deserializing it SHALL produce an equivalent medicines array (round-trip property).
8. THE Prescription_Service SHALL allow a user with the `doctor` role to create a new Prescription by copying the medicines array from a previous Prescription for the same patient (the "copy from last visit" flow), with all fields editable before saving.

---

### Requirement 6: WhatsApp Communication Backbone

**User Story:** As a clinic owner, I want every patient touchpoint — from booking to follow-up — delivered via WhatsApp automatically, so that patients stay informed and no-shows are reduced without any manual effort from staff.

#### Acceptance Criteria

1. WHEN an Appointment with status `scheduled` is created, THE WhatsApp_Service SHALL enqueue a reminder job via BullMQ with a delay calculated so the job fires 1 hour before the scheduled datetime.
2. WHEN a Prescription PDF is generated, THE WhatsApp_Service SHALL send a message to the Patient's phone number containing a link to download the Prescription PDF.
3. WHEN a follow-up date is scheduled on a Prescription, THE WhatsApp_Service SHALL send a reminder to the Patient's phone number 24 hours before the follow-up date.
4. THE WhatsApp_Service SHALL log every outbound message attempt with: recipient phone number, message type, timestamp, and delivery status (`sent`, `failed`).
5. IF the WhatsApp_Service fails to deliver a message, THEN THE WhatsApp_Service SHALL update the log entry status to `failed` and SHALL NOT retry automatically in the MVP.
6. WHERE the WhatsApp integration is configured in mock mode, THE WhatsApp_Service SHALL write message payloads to a local log file instead of calling an external API.
7. THE WhatsApp_Service SHALL format all phone numbers to E.164 format before attempting delivery.
8. THE WhatsApp_Service SHALL use BullMQ backed by Redis for all job scheduling, replacing any in-memory or cron-based scheduling.
9. THE WhatsApp_Service SHALL support the following message types, covering every patient touchpoint: `appointment_reminder`, `prescription_link`, `follow_up_reminder`.

---

### Requirement 7: Billing *(Phase 2 — not in MVP)*

**User Story:** As a clinic owner or staff member, I want to record payments and generate invoices, so that I can track the clinic's revenue accurately.

#### Acceptance Criteria

1. THE Billing_Service SHALL allow authorized users to create a payment record linked to an Appointment, containing: amount (in INR paise), payment method (`cash`, `upi`, `card`), and optional notes.
2. WHEN a payment record is created, THE Billing_Service SHALL associate it with the requesting user's clinic_id.
3. THE Billing_Service SHALL generate an Invoice record containing: invoice number, clinic details, patient name, line items, total amount, and payment status (`paid`, `pending`).
4. WHEN a payment record is created for an Appointment, THE Billing_Service SHALL update the associated Invoice status to `paid`.
5. THE Billing_Service SHALL return a paginated list of payment records filtered by the requesting user's clinic_id, supporting filtering by date range and payment method.
6. WHEN a payment amount of zero or less is submitted, THE Billing_Service SHALL return an HTTP 400 response.

---

### Requirement 8: Front Desk View

**User Story:** As a clinic receptionist or staff member, I want the first screen I see to show the live queue, today's patients, and quick actions, so that I can manage patient flow from the moment I open the app — without navigating menus.

#### Acceptance Criteria

1. THE Front_Desk_Service SHALL return the following data scoped to the requesting user's clinic_id: the current "now serving" token number for today's queue, the count of patients currently waiting in today's queue, today's Appointments list (including patient name, scheduled time, and status), and the count of follow-ups due within the next 7 days.
2. WHEN the Front Desk data is requested, THE Front_Desk_Service SHALL return a response within 2 seconds.
3. THE Front_Desk_Service SHALL expose a "call next token" action that advances the queue's "now serving" counter by 1 and returns the next patient's details.
4. THE Front_Desk_Service SHALL expose a "quick-add patient" action that creates a Patient record and assigns a Token in a single operation, completing within 5 seconds.
5. WHILE a Clinic has zero Appointments and zero queue tokens for today, THE Front_Desk_Service SHALL return zero for all count metrics rather than an error.
6. THE Front_Desk_Service SHALL return today's Appointments list sorted by scheduled time in ascending order.

---

### Requirement 9: Public Booking Page *(Phase 2 — not in MVP)*

**User Story:** As a patient, I want to book an appointment online via the clinic's public page, so that I can schedule a visit without calling the clinic.

#### Acceptance Criteria

1. THE Booking_Page SHALL be accessible at the URL path `/clinic/:slug` without requiring authentication.
2. WHEN a valid clinic slug is requested, THE Booking_Page SHALL display the Clinic's name, address, phone number, and available appointment slots.
3. WHEN an unauthenticated user submits a booking form with name, phone number, preferred date, and optional notes, THE Appointment_Service SHALL create an Appointment with status `scheduled` and associate it with the Clinic identified by the slug.
4. IF a slug is requested that does not match any registered Clinic, THEN THE Booking_Page SHALL return an HTTP 404 response.
5. WHEN a booking is successfully submitted via the Booking_Page, THE WhatsApp_Service SHALL send a confirmation message to the submitted phone number.
6. THE Booking_Page SHALL display available time slots based on the Clinic's configured working hours, excluding already-booked slots.

---

### Requirement 10: Multi-Tenancy and Data Isolation

**User Story:** As a clinic owner, I want my clinic's data to be completely isolated from other clinics, so that patient privacy and data security are guaranteed.

#### Acceptance Criteria

1. THE Platform SHALL include `clinic_id` as a non-nullable foreign key on every table that stores clinic-specific data: users, patients, appointments, prescriptions, payments, followups, queue_tokens, follow_ups, prescription_templates.
2. WHEN any data query is executed by an authenticated user, THE Platform SHALL automatically scope the query to the authenticated user's clinic_id.
3. THE Platform SHALL use UUIDs as primary keys for all tables.
4. THE Platform SHALL include `created_at` and `updated_at` timestamp columns on all tables, with `updated_at` automatically updated on every record modification.
5. IF a request attempts to read or modify a record whose clinic_id does not match the authenticated user's clinic_id, THEN THE Platform SHALL return an HTTP 403 response without exposing the existence of the record.

---

### Requirement 11: Queue and Token System *(Primary Entry Point)*

**User Story:** As a clinic receptionist, I want to assign tokens to walk-in patients and manage the queue from the Front Desk screen, so that patients are served in order and the clinic flow is visible at a glance — this is the first action taken when any patient arrives.

#### Acceptance Criteria

1. WHEN a walk-in patient arrives, THE Queue_Service SHALL assign the next sequential token number for that clinic's current date, starting at 1 each day.
2. WHEN a token is assigned, THE Queue_Service SHALL record the patient name, phone number, token number, clinic_id, and the queue date (date only, not datetime).
3. WHEN a token is assigned and the patient has a phone number, THE WhatsApp_Service SHALL send a confirmation message to the patient's phone number containing their token number and estimated position in the queue.
4. WHEN a staff member calls the next token, THE Queue_Service SHALL advance the "now serving" counter by 1 and return the token details for the called token.
5. WHEN a token is called, THE Queue_Service SHALL record a `called_at` timestamp on the token record.
6. WHEN the queue status is requested, THE Queue_Service SHALL return the current "now serving" token number and the count of patients still waiting (tokens issued but not yet called).
7. WHEN a patient's waiting time is requested, THE Queue_Service SHALL return the elapsed time in minutes since their token was issued.
8. THE Queue_Service SHALL maintain independent token sequences per clinic — tokens issued for one clinic SHALL NOT affect the token numbering of any other clinic.

---

### Requirement 12: Follow-up Engine *(Repeat Business Automation)*

**User Story:** As a doctor, I want to schedule follow-up visits and have the system automatically remind patients via WhatsApp, so that patients with ongoing conditions return for continued care — driving repeat visits and long-term clinic revenue.

#### Acceptance Criteria

1. WHEN a doctor creates a Prescription, THE Prescription_Service SHALL allow optionally specifying a `follow_up_date` (a future date for the patient's next visit).
2. WHEN a `follow_up_date` is specified on a Prescription, THE Follow_Up_Service SHALL create a FOLLOW_UPS record linking the patient_id, clinic_id, prescription_id, and the scheduled follow-up date.
3. WHEN a patient has 3 or more completed Appointments within a Clinic, THE Patient_Service SHALL tag that patient as a chronic patient by setting `is_chronic = true` on their Patient record.
4. WHEN a follow-up date is within 24 hours of the current time, THE Follow_Up_Service SHALL enqueue a WhatsApp reminder via BullMQ to the patient's phone number.
5. WHEN a follow-up WhatsApp reminder is sent, THE WhatsApp_Service SHALL log the message with `message_type = 'follow_up_reminder'`.
6. THE Front_Desk_Service SHALL include the count of follow-ups with a scheduled date within the next 7 days as the `upcomingFollowups` metric.

---

### Requirement 13: Prescription Templates *(Phase 2 — not in MVP)*

**User Story:** As a doctor, I want to save and reuse prescription templates, so that I can quickly create prescriptions for common conditions without re-entering the same medicines every time.

#### Acceptance Criteria

1. THE Prescription_Service SHALL allow a user with the `doctor` role to create a named prescription template containing: a template name and a medicines array (each item having name, dosage, frequency, and duration).
2. WHEN a template is created, THE Prescription_Service SHALL associate it with the requesting user's clinic_id and doctor_id.
3. THE Prescription_Service SHALL return a list of prescription templates scoped to the requesting user's clinic_id, supporting search by template name.
4. THE Prescription_Service SHALL allow a doctor to update or delete a template they created.
5. WHEN a prescription is created with an optional `templateId` field, THE Prescription_Service SHALL pre-fill the medicines array from the referenced template, allowing the doctor to override individual fields before saving.
6. WHEN a `templateId` is provided that does not belong to the requesting user's clinic, THE Prescription_Service SHALL return an HTTP 403 response.
7. THE Prescription_Service SHALL allow a doctor to create a template directly from an existing prescription by copying its medicines array.

---

### Requirement 14: Speed SLA

**User Story:** As a clinic receptionist, I want every action I take to feel instant, so that the system never creates a bottleneck during a busy clinic day.

#### Acceptance Criteria

1. WHEN a staff user adds a new patient via the quick-add flow, THE Platform SHALL complete the patient creation and token assignment within 3 seconds of form submission.
2. WHEN a staff user assigns a token to a walk-in patient, THE Queue_Service SHALL return the assigned token number within 1 second.
3. WHEN a staff user taps "Call Next", THE Front_Desk_Service SHALL advance the queue and return the next patient's details within 1 second.
4. THE Platform SHALL complete all other user-facing write operations (appointment creation, prescription creation) within 5 seconds of receiving the request under normal load.
5. THE Platform SHALL complete all user-facing read operations (Front Desk view, patient list, appointment list, queue status) within 2 seconds of receiving the request under normal load.
6. WHEN a PDF generation request is received for a valid Prescription, THE Prescription_Service SHALL return the PDF within 5 seconds.
7. IF a user-facing operation exceeds its time limit, THEN THE Platform SHALL return an HTTP 504 response with a descriptive timeout message rather than leaving the client waiting indefinitely.

---

### Requirement 15: Zero-Training Onboarding

**User Story:** As a clinic owner, I want a new receptionist to be able to learn the system in 10 minutes or less, so that staff turnover never disrupts clinic operations.

#### Acceptance Criteria

1. THE Platform SHALL present the Front Desk view as the default screen after login for users with the `staff` role, requiring zero navigation to reach the primary workflow.
2. THE Front_Desk_Service SHALL expose the three primary actions — add patient, assign token, and call next — as top-level controls on the Front Desk screen, requiring no more than one tap or click to initiate each action.
3. THE Platform SHALL display the current queue state (now serving number, waiting count) without requiring any user action to refresh, updating automatically when the queue changes.
4. WHEN a staff user completes the add-patient and token-assignment flow for the first time, THE Platform SHALL complete the flow in 3 steps or fewer: enter patient details → confirm → token assigned.
5. THE clinic onboarding flow SHALL complete in exactly 4 steps with no configuration screens required: sign up → clinic auto-created → Front Desk opens → add first patient. No working hours setup, no profile completion, and no tutorial screens SHALL be required before the receptionist can add the first patient.
6. WHEN a new clinic owner signs up, THE Platform SHALL auto-create the clinic record with sensible defaults (working hours 9am–6pm Mon–Sat) so the owner can start using the system immediately without any configuration.

---

### Requirement 18: Daily Retention Loop

**User Story:** As a clinic owner, I want the system to be something my staff opens every morning and relies on throughout the day, so that it becomes indispensable to clinic operations rather than optional software.

#### Acceptance Criteria

1. THE Platform SHALL support the following daily loop without any manual intervention from staff: morning — receptionist opens app and sees today's queue and appointments; during the day — patients arrive, tokens are assigned, WhatsApp confirmations sent automatically; doctor sees patients and creates prescriptions, WhatsApp prescription links sent automatically; end of day — follow-up reminders are scheduled and will fire automatically the next day.
2. WHEN a patient receives a WhatsApp message (token confirmation, prescription link, or follow-up reminder), THE message SHALL include the clinic's name so the patient associates the communication with the clinic — not with an unknown number.
3. THE Follow_Up_Service SHALL ensure that every patient who receives a follow-up reminder via WhatsApp is brought back to the same clinic — the reminder message SHALL include the clinic's name and phone number so the patient can call to confirm.
4. THE Platform SHALL require zero daily setup from staff — the queue resets automatically at midnight, token numbering restarts at 1, and the Front Desk shows today's data without any manual date selection.

---

### Requirement 17: Doctor Fast-Prescription Flow

**User Story:** As a doctor, I want to open a patient, write a prescription, and set a follow-up in under 10 seconds, so that I can see more patients without being slowed down by the system.

#### Acceptance Criteria

1. THE Prescription_Service SHALL allow a doctor to create a Prescription with a minimum of two fields: patient identifier and medicines array — all other fields are optional.
2. WHEN a doctor opens a patient's record, THE Patient_Service SHALL return the patient's last prescription (most recent by `created_at`) in the same response, so the doctor can review previous treatment without a separate request.
3. THE Prescription_Service SHALL allow a doctor to copy the medicines array from the patient's last prescription into a new prescription in a single action (the "copy from last visit" flow), with all fields editable before saving.
4. WHEN a doctor saves a prescription with a `follow_up_date`, THE system SHALL complete both the prescription creation and the follow-up scheduling in a single request — no separate follow-up creation step is required.
5. THE doctor's prescription creation flow SHALL require no more than 3 taps to complete for a returning patient using the copy-from-last-visit flow: open patient → copy last prescription → save.

---

### Requirement 16: Live Clinic Control Screen *(Killer Feature)*

**User Story:** As a receptionist or clinic owner, I want a single screen that shows me everything happening in the clinic right now — queue, patients, follow-up alerts — so that I never need to navigate away to understand the clinic's current state.

#### Acceptance Criteria

1. THE Front_Desk_Service SHALL serve a single "Live Clinic Control Screen" that displays simultaneously: the current "now serving" token number (large, prominent), the count of patients waiting, a "Call Next" button, an "Add Patient" button, today's appointment list with patient names and times, and a follow-up alert count for the next 7 days.
2. THE Live Clinic Control Screen SHALL be the complete operational interface for a receptionist — all primary daily actions (add patient, call next, view today's schedule) are accessible without leaving this screen.
3. WHEN the queue state changes (token called, new token assigned), THE Live Clinic Control Screen SHALL reflect the updated state within 3 seconds without requiring a manual page refresh.
4. THE Live Clinic Control Screen SHALL display a visual alert (badge or highlight) when there are follow-ups due within the next 7 days, so the doctor is reminded without any staff action.
5. WHEN a clinic has zero patients waiting and zero appointments today, THE Live Clinic Control Screen SHALL display a clear empty state rather than zeros or errors, guiding the receptionist to add the first patient.
6. WHEN a staff user taps "Call Next", THE Platform SHALL immediately update the "Now Serving" number on screen, highlight the called patient's row in the appointment list, and show the patient's name prominently — no page reload required.
7. WHEN a staff user completes the "Add Patient" quick-add flow, THE Platform SHALL automatically display the newly assigned token number in a confirmation state on the same screen, and increment the waiting count — the receptionist sees the result without any navigation.
8. WHEN a new token is assigned by any user in the clinic, THE Live Clinic Control Screen SHALL update the waiting count for all active sessions within 3 seconds — so a receptionist on one device and the doctor on another always see the same queue state.
