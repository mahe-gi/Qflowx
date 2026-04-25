import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { FollowUp } from './follow-up.entity';
import { WhatsAppService } from '../whatsapp/whatsapp.service';

export interface FollowUpReminderJob {
  followUpId: string;
  clinicId: string;
  patientId: string;
}

@Processor('followup-reminders')
export class FollowUpWorker {
  constructor(
    @InjectRepository(FollowUp) private followUpRepo: Repository<FollowUp>,
    private dataSource: DataSource,
    private whatsAppService: WhatsAppService,
  ) {}

  @Process('send-reminder')
  async handleReminder(job: Job<FollowUpReminderJob>): Promise<void> {
    const { followUpId, clinicId, patientId } = job.data;

    const followUp = await this.followUpRepo.findOne({ where: { id: followUpId } });
    if (!followUp || followUp.status !== 'pending' || followUp.remindedAt) return;

    const [patientRows, clinicRows] = await Promise.all([
      this.dataSource.query(`SELECT phone FROM patients WHERE id = $1`, [patientId]),
      this.dataSource.query(`SELECT name, phone FROM clinics WHERE id = $1`, [clinicId]),
    ]);

    const patientPhone: string = patientRows[0]?.phone;
    const clinicName: string = clinicRows[0]?.name ?? 'Clinic';
    const clinicPhone: string = clinicRows[0]?.phone ?? '';

    if (!patientPhone) return;

    await this.whatsAppService.sendFollowUpReminder(
      clinicId,
      clinicName,
      clinicPhone,
      patientPhone,
      followUp.scheduledDate,
    );

    await this.followUpRepo.update(followUpId, { remindedAt: new Date() });
  }
}
