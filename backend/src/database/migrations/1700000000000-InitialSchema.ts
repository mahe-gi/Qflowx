import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE clinics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        address TEXT,
        phone VARCHAR(20),
        logo_url TEXT,
        working_hours JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'doctor', 'staff')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE patients (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        full_name VARCHAR(255) NOT NULL,
        age INT,
        phone VARCHAR(20),
        gender VARCHAR(20),
        medical_history TEXT,
        is_chronic BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE appointments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        patient_id UUID NOT NULL REFERENCES patients(id),
        doctor_id UUID NOT NULL REFERENCES users(id),
        scheduled_at TIMESTAMPTZ NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE prescriptions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        appointment_id UUID NOT NULL REFERENCES appointments(id),
        patient_id UUID NOT NULL REFERENCES patients(id),
        doctor_id UUID NOT NULL REFERENCES users(id),
        clinical_notes TEXT,
        medicines JSONB NOT NULL DEFAULT '[]',
        pdf_url TEXT,
        follow_up_date DATE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE queue_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        token_number INT NOT NULL,
        queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
        patient_name VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        called_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (clinic_id, queue_date, token_number)
      );

      CREATE TABLE follow_ups (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        patient_id UUID NOT NULL REFERENCES patients(id),
        prescription_id UUID NOT NULL REFERENCES prescriptions(id),
        scheduled_date DATE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
        reminded_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE whatsapp_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id),
        recipient_phone VARCHAR(20) NOT NULL,
        message_type VARCHAR(50) NOT NULL CHECK (message_type IN ('token_confirmation', 'appointment_reminder', 'prescription_link', 'booking_confirmation', 'follow_up_reminder')),
        payload JSONB,
        delivery_status VARCHAR(20) NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'failed')),
        sent_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      -- Indexes
      CREATE INDEX idx_users_clinic_id ON users(clinic_id);
      CREATE INDEX idx_patients_clinic_id ON patients(clinic_id);
      CREATE INDEX idx_patients_phone ON patients(clinic_id, phone);
      CREATE INDEX idx_appointments_clinic_date ON appointments(clinic_id, scheduled_at);
      CREATE INDEX idx_appointments_doctor ON appointments(clinic_id, doctor_id, scheduled_at);
      CREATE INDEX idx_prescriptions_clinic ON prescriptions(clinic_id);
      CREATE INDEX idx_whatsapp_logs_clinic ON whatsapp_logs(clinic_id, sent_at);
      CREATE INDEX idx_queue_tokens_clinic_date ON queue_tokens(clinic_id, queue_date);
      CREATE INDEX idx_follow_ups_clinic_date ON follow_ups(clinic_id, scheduled_date);
      CREATE INDEX idx_follow_ups_patient ON follow_ups(clinic_id, patient_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS whatsapp_logs;
      DROP TABLE IF EXISTS follow_ups;
      DROP TABLE IF EXISTS queue_tokens;
      DROP TABLE IF EXISTS prescriptions;
      DROP TABLE IF EXISTS appointments;
      DROP TABLE IF EXISTS patients;
      DROP TABLE IF EXISTS users;
      DROP TABLE IF EXISTS clinics;
    `);
  }
}
