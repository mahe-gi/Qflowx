import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { FollowUp } from './follow-up.entity';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { FollowUpReminderJob } from './follow-up.worker';

@Injectable()
export class FollowUpService {
  constructor(
    @InjectRepository(FollowUp) private followUpRepo: Repository<FollowUp>,
    private dataSource: DataSource,
    private whatsAppService: WhatsAppService,
    @InjectQueue('followup-reminders') private reminderQueue: Queue,
  ) {}

  async create(params: {
    clinicId: string;
    patientId: string;
    prescriptionId: string;
    followUpDate: string;
  }): Promise<FollowUp> {
    const followUp = this.followUpRepo.create({
      clinicId: params.clinicId,
      patientId: params.patientId,
      prescriptionId: params.prescriptionId,
      scheduledDate: params.followUpDate,
      status: 'pending',
    });
    const saved = await this.followUpRepo.save(followUp);

    // Schedule reminder for 8 AM on the follow-up date
    const followUpDay = new Date(params.followUpDate);
    followUpDay.setHours(8, 0, 0, 0);
    const delay = followUpDay.getTime() - Date.now();

    if (delay > 0) {
      const jobData: FollowUpReminderJob = {
        followUpId: saved.id,
        clinicId: params.clinicId,
        patientId: params.patientId,
      };
      await this.reminderQueue.add('send-reminder', jobData, {
        delay,
        attempts: 3,
        backoff: { type: 'exponential', delay: 60_000 },
        removeOnComplete: true,
      });
    }

    return saved;
  }

  async findAll(
    clinicId: string,
    filters: { status?: string; from?: string; to?: string },
  ): Promise<FollowUp[]> {
    const qb = this.followUpRepo
      .createQueryBuilder('f')
      .where('f.clinic_id = :clinicId', { clinicId })
      .orderBy('f.scheduled_date', 'ASC');

    if (filters.status) qb.andWhere('f.status = :status', { status: filters.status });
    if (filters.from) qb.andWhere('f.scheduled_date >= :from', { from: filters.from });
    if (filters.to) qb.andWhere('f.scheduled_date <= :to', { to: filters.to });

    return qb.getMany();
  }

  async complete(id: string, clinicId: string): Promise<FollowUp> {
    const followUp = await this.followUpRepo.findOne({ where: { id } });
    if (!followUp) throw new NotFoundException('Follow-up not found');
    if (followUp.clinicId !== clinicId) throw new ForbiddenException();
    followUp.status = 'completed';
    return this.followUpRepo.save(followUp);
  }

  async getUpcoming(clinicId: string) {
    const followUps = await this.dataSource.query(
      `SELECT * FROM follow_ups
       WHERE clinic_id = $1
       AND status = 'pending'
       AND scheduled_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
       ORDER BY scheduled_date ASC`,
      [clinicId],
    );
    return { count: followUps.length, followups: followUps };
  }
}
