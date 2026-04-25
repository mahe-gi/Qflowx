import { MigrationInterface, QueryRunner } from 'typeorm';

export class NullableAppointmentId1700000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Make appointment_id nullable to support walk-in prescriptions
    await queryRunner.query(`
      ALTER TABLE prescriptions
        ALTER COLUMN appointment_id DROP NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert — only safe if no NULL rows exist
    await queryRunner.query(`
      ALTER TABLE prescriptions
        ALTER COLUMN appointment_id SET NOT NULL;
    `);
  }
}
