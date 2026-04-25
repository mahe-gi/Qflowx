import { MigrationInterface, QueryRunner } from 'typeorm';

export class PhoneAuthAndPasswordReset1700000000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Phone auth fields on users
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS phone VARCHAR(20) UNIQUE,
        ADD COLUMN IF NOT EXISTS is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
        ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMPTZ;
    `);

    // email is now optional (phone-only users won't have one)
    await queryRunner.query(`
      ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
    `);

    // password_hash is now optional (phone-only users have no password initially)
    await queryRunner.query(`
      ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
      CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_users_reset_token;
      DROP INDEX IF EXISTS idx_users_phone;
      ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
      ALTER TABLE users ALTER COLUMN email SET NOT NULL;
      ALTER TABLE users
        DROP COLUMN IF EXISTS reset_token_expires_at,
        DROP COLUMN IF EXISTS reset_token,
        DROP COLUMN IF EXISTS is_phone_verified,
        DROP COLUMN IF EXISTS phone;
    `);
  }
}
