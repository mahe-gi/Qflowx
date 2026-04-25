import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment } from './appointment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { PatientService } from '../patient/patient.service';

// Valid transitions: scheduled → completed | cancelled
const VALID_TRANSITIONS: Record<string, string[]> = {
  scheduled: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

@Injectable()
export class AppointmentService {
  constructor(
    @InjectRepository(Appointment) private appointmentRepo: Repository<Appointment>,
    private patientService: PatientService,
  ) {}

  async create(clinicId: string, dto: CreateAppointmentDto): Promise<Appointment> {
    // Check for overlapping appointment for the same doctor
    const overlap = await this.appointmentRepo
      .createQueryBuilder('a')
      .where('a.clinic_id = :clinicId', { clinicId })
      .andWhere('a.doctor_id = :doctorId', { doctorId: dto.doctorId })
      .andWhere('a.status = :status', { status: 'scheduled' })
      .andWhere('a.scheduled_at = :scheduledAt', { scheduledAt: dto.scheduledAt })
      .getOne();

    if (overlap) {
      throw new ConflictException({
        message: 'Doctor already has an appointment at this time',
        conflictingAppointmentId: overlap.id,
      });
    }

    const appointment = this.appointmentRepo.create({
      clinicId,
      patientId: dto.patientId,
      doctorId: dto.doctorId,
      scheduledAt: new Date(dto.scheduledAt),
      notes: dto.notes ?? null,
      status: 'scheduled',
    });

    return this.appointmentRepo.save(appointment);
  }

  async findAll(
    clinicId: string,
    filters: { from?: string; to?: string; status?: string; doctorId?: string },
  ) {
    const qb = this.appointmentRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.patient', 'patient')
      .where('a.clinic_id = :clinicId', { clinicId })
      .orderBy('a.scheduled_at', 'ASC');

    if (filters.from) qb.andWhere('a.scheduled_at >= :from', { from: filters.from });
    if (filters.to) qb.andWhere('a.scheduled_at <= :to', { to: filters.to });
    if (filters.status) qb.andWhere('a.status = :status', { status: filters.status });
    if (filters.doctorId) qb.andWhere('a.doctor_id = :doctorId', { doctorId: filters.doctorId });

    return qb.getMany();
  }

  async findOne(id: string, clinicId: string): Promise<Appointment> {
    const appointment = await this.appointmentRepo.findOne({
      where: { id },
      relations: ['patient'],
    });
    if (!appointment) throw new NotFoundException('Appointment not found');
    if (appointment.clinicId !== clinicId) throw new ForbiddenException();
    return appointment;
  }

  async updateStatus(
    id: string,
    clinicId: string,
    dto: UpdateAppointmentStatusDto,
  ): Promise<Appointment> {
    const appointment = await this.findOne(id, clinicId);

    const validTransitions = VALID_TRANSITIONS[appointment.status] ?? [];
    if (!validTransitions.includes(dto.status)) {
      throw new UnprocessableEntityException({
        message: 'Invalid status transition',
        currentStatus: appointment.status,
        validTransitions,
      });
    }

    appointment.status = dto.status;
    const saved = await this.appointmentRepo.save(appointment);

    // Trigger chronic patient tagging when appointment is completed
    if (dto.status === 'completed') {
      await this.patientService.refreshChronicTag(appointment.patientId);
    }

    return saved;
  }
}
