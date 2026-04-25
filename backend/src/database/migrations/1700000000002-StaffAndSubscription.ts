import { MigrationInterface, QueryRunner } from 'typeorm';

export class StaffAndSubscription1700000000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Feature 1: add name column to users for staff display
    await queryRunner.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(255);
    `);

    // Feature 2: add patient_id to queue_tokens (nullable for backward compat)
    await queryRunner.query(`
      ALTER TABLE queue_tokens
        ADD COLUMN IF NOT EXISTS patient_id UUID REFERENCES patients(id) ON DELETE SET NULL;
      CREATE INDEX IF NOT EXISTS idx_queue_tokens_patient_id ON queue_tokens(patient_id);
    `);

    // Feature 4: subscription fields on clinics
    await queryRunner.query(`
      ALTER TABLE clinics
        ADD COLUMN IF NOT EXISTS plan VARCHAR(10) NOT NULL DEFAULT 'free'
          CHECK (plan IN ('free', 'pro')),
        ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
    `);

    // Set trial_ends_at for existing clinics (14 days from now)
    await queryRunner.query(`
      UPDATE clinics SET trial_ends_at = NOW() + INTERVAL '14 days'
      WHERE trial_ends_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE clinics DROP COLUMN IF EXISTS trial_ends_at;
      ALTER TABLE clinics DROP COLUMN IF EXISTS plan;
      ALTER TABLE queue_tokens DROP COLUMN IF EXISTS patient_id;
      ALTER TABLE users DROP COLUMN IF EXISTS name;
    `);
  }
}
