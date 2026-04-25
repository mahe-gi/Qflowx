import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { QueueToken } from './queue-token.entity';
import { AssignTokenDto } from './dto/assign-token.dto';
import { WhatsAppService } from '../whatsapp/whatsapp.service';

@Injectable()
export class QueueService {
  constructor(
    @InjectRepository(QueueToken) private tokenRepo: Repository<QueueToken>,
    private dataSource: DataSource,
    private whatsAppService: WhatsAppService,
  ) {}

  async assignToken(clinicId: string, dto: AssignTokenDto) {
    const tokenResult = await this.dataSource.transaction(async (manager) => {
      // Lock existing rows for this clinic+date first (prevents race conditions)
      await manager.query(
        `SELECT id FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = CURRENT_DATE
         FOR UPDATE`,
        [clinicId],
      );

      // Now safely compute next token number
      const result = await manager.query(
        `SELECT COALESCE(MAX(token_number), 0) + 1 AS next_token
         FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = CURRENT_DATE`,
        [clinicId],
      );
      const tokenNumber: number = result[0].next_token;

      const queueDate = new Date().toISOString().split('T')[0];
      const token = manager.create(QueueToken, {
        clinicId,
        tokenNumber,
        queueDate,
        patientName: dto.patientName,
        phone: dto.phone ?? null,
      });
      const saved = await manager.save(token);

      const waitingResult = await manager.query(
        `SELECT COUNT(*) as waiting FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = CURRENT_DATE AND called_at IS NULL`,
        [clinicId],
      );
      const waitingPosition = parseInt(waitingResult[0].waiting, 10);

      return {
        tokenNumber: saved.tokenNumber,
        queueDate: saved.queueDate,
        issuedAt: saved.issuedAt,
        waitingPosition,
      };
    });

    // Fire-and-forget WhatsApp token confirmation
    if (dto.phone) {
      const clinicRows = await this.dataSource.query(
        `SELECT name FROM clinics WHERE id = $1`,
        [clinicId],
      );
      const clinicName: string = clinicRows[0]?.name ?? 'Clinic';
      this.whatsAppService
        .sendTokenConfirmation(
          clinicId,
          clinicName,
          dto.phone,
          tokenResult.tokenNumber,
          tokenResult.waitingPosition,
        )
        .catch(() => undefined);
    }

    return tokenResult;
  }

  async getStatus(clinicId: string) {
    const today = new Date().toISOString().split('T')[0];

    const nowServingResult = await this.tokenRepo.query(
      `SELECT COALESCE(MAX(token_number), 0) as now_serving
       FROM queue_tokens
       WHERE clinic_id = $1 AND queue_date = $2 AND called_at IS NOT NULL`,
      [clinicId, today],
    );

    const waitingResult = await this.tokenRepo.query(
      `SELECT COUNT(*) as waiting
       FROM queue_tokens
       WHERE clinic_id = $1 AND queue_date = $2 AND called_at IS NULL`,
      [clinicId, today],
    );

    return {
      nowServing: parseInt(nowServingResult[0].now_serving, 10),
      waiting: parseInt(waitingResult[0].waiting, 10),
      queueDate: today,
    };
  }

  async callNext(clinicId: string) {
    return this.dataSource.transaction(async (manager) => {
      // Atomic: find + lock + update in one statement — no race condition
      const result = await manager.query(
        `UPDATE queue_tokens
         SET called_at = NOW(), updated_at = NOW()
         WHERE id = (
           SELECT id FROM queue_tokens
           WHERE clinic_id = $1
             AND queue_date = CURRENT_DATE
             AND called_at IS NULL
           ORDER BY token_number ASC
           LIMIT 1
           FOR UPDATE SKIP LOCKED
         )
         RETURNING token_number, patient_name, phone, called_at`,
        [clinicId],
      );

      if (!result.length) throw new NotFoundException('No patients waiting in queue');

      return {
        tokenNumber: result[0].token_number,
        patientName: result[0].patient_name,
        phone: result[0].phone,
        calledAt: result[0].called_at,
      };
    });
  }

  async getTodayQueue(clinicId: string) {
    const today = new Date().toISOString().split('T')[0];
    const rows = await this.tokenRepo.query(
      `SELECT token_number, patient_name, phone, issued_at, called_at
       FROM queue_tokens
       WHERE clinic_id = $1 AND queue_date = $2
       ORDER BY token_number ASC`,
      [clinicId, today],
    );
    return rows.map((r: {
      token_number: number;
      patient_name: string;
      phone: string | null;
      issued_at: string;
      called_at: string | null;
    }) => ({
      tokenNumber: r.token_number,
      patientName: r.patient_name,
      phone: r.phone,
      issuedAt: r.issued_at,
      calledAt: r.called_at,
      status: r.called_at ? 'called' : 'waiting',
    }));
  }

  // Returns the most recently called token today — uses direct patient_id FK (no name join)
  async getCurrentPatient(clinicId: string) {
    const rows = await this.tokenRepo.query(
      `SELECT token_number, patient_name, patient_id, called_at
       FROM queue_tokens
       WHERE clinic_id = $1
         AND queue_date = CURRENT_DATE
         AND called_at IS NOT NULL
       ORDER BY called_at DESC
       LIMIT 1`,
      [clinicId],
    );
    if (!rows.length) return null;
    return {
      tokenNumber: rows[0].token_number,
      patientName: rows[0].patient_name,
      patientId: rows[0].patient_id ?? null,
      calledAt: rows[0].called_at,
    };
  }
}
