import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Patient } from '../patient/patient.entity';
import { QueueToken } from '../queue/queue-token.entity';
import { QueueService } from '../queue/queue.service';
import { QuickAddDto } from './dto/quick-add.dto';

// FREE plan daily patient limit
const FREE_PLAN_DAILY_LIMIT = 30;

@Injectable()
export class FrontDeskService {
  constructor(
    @InjectRepository(Patient) private patientRepo: Repository<Patient>,
    @InjectRepository(QueueToken) private tokenRepo: Repository<QueueToken>,
    private queueService: QueueService,
    private dataSource: DataSource,
  ) {}

  async getFrontDesk(clinicId: string) {
    const today = new Date().toISOString().split('T')[0];

    const nowServingResult = await this.tokenRepo.query(
      `SELECT COALESCE(MAX(token_number), 0) as now_serving
       FROM queue_tokens WHERE clinic_id = $1 AND queue_date = $2 AND called_at IS NOT NULL`,
      [clinicId, today],
    );
    const waitingResult = await this.tokenRepo.query(
      `SELECT COUNT(*) as waiting
       FROM queue_tokens WHERE clinic_id = $1 AND queue_date = $2 AND called_at IS NULL`,
      [clinicId, today],
    );
    const followupsResult = await this.dataSource.query(
      `SELECT COUNT(*) as count FROM follow_ups
       WHERE clinic_id = $1 AND status = 'pending'
       AND scheduled_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'`,
      [clinicId],
    );
    const todayAppointments = await this.dataSource.query(
      `SELECT a.id, a.scheduled_at, a.status, a.notes,
              p.full_name as patient_name, p.id as patient_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       WHERE a.clinic_id = $1
       AND DATE(a.scheduled_at) = CURRENT_DATE
       ORDER BY a.scheduled_at ASC`,
      [clinicId],
    );

    return {
      queueNowServing: parseInt(nowServingResult[0].now_serving, 10),
      queueWaiting: parseInt(waitingResult[0].waiting, 10),
      upcomingFollowups: parseInt(followupsResult[0].count, 10),
      todayAppointmentsList: todayAppointments,
    };
  }

  async callNext(clinicId: string) {
    return this.queueService.callNext(clinicId);
  }

  async quickAdd(
    clinicId: string,
    dto: QuickAddDto,
    plan: string = 'free',
    trialActive: boolean = false,
  ) {
    // Subscription enforcement: FREE plan after trial expires → cap at 30 patients/day
    if (plan === 'free' && !trialActive) {
      const today = new Date().toISOString().split('T')[0];
      const countResult = await this.tokenRepo.query(
        `SELECT COUNT(*) as count FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = $2`,
        [clinicId, today],
      );
      const todayCount = parseInt(countResult[0].count, 10);
      if (todayCount >= FREE_PLAN_DAILY_LIMIT) {
        throw new ForbiddenException(
          `Free plan limit reached (${FREE_PLAN_DAILY_LIMIT} patients/day). Upgrade to Pro for unlimited access.`,
        );
      }
    }

    return this.dataSource.transaction(async (manager) => {
      const patient = manager.create(Patient, {
        clinicId,
        fullName: dto.patientName,
        phone: dto.phone ?? null,
        gender: dto.gender ?? null,
        age: dto.age ?? null,
      });
      const savedPatient = await manager.save(patient);

      await manager.query(
        `SELECT id FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = CURRENT_DATE
         FOR UPDATE`,
        [clinicId],
      );

      const tokenResult = await manager.query(
        `SELECT COALESCE(MAX(token_number), 0) + 1 AS next_token
         FROM queue_tokens
         WHERE clinic_id = $1 AND queue_date = CURRENT_DATE`,
        [clinicId],
      );
      const tokenNumber: number = tokenResult[0].next_token;
      const queueDate = new Date().toISOString().split('T')[0];

      const token = manager.create(QueueToken, {
        clinicId,
        tokenNumber,
        queueDate,
        patientName: dto.patientName,
        phone: dto.phone ?? null,
        patientId: savedPatient.id,
      });
      const savedToken = await manager.save(token);

      return {
        patient: savedPatient,
        token: {
          tokenNumber: savedToken.tokenNumber,
          queueDate: savedToken.queueDate,
          issuedAt: savedToken.issuedAt,
        },
      };
    });
  }
}
