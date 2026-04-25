import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patient } from './patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(Patient) private patientRepo: Repository<Patient>,
  ) {}

  async create(clinicId: string, dto: CreatePatientDto): Promise<Patient> {
    const patient = this.patientRepo.create({ ...dto, clinicId });
    return this.patientRepo.save(patient);
  }

  async findAll(clinicId: string, search?: string, page = 1, limit = 20) {
    const qb = this.patientRepo.createQueryBuilder('p')
      .where('p.clinic_id = :clinicId', { clinicId })
      .orderBy('p.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      qb.andWhere('(p.full_name ILIKE :search OR p.phone ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string, clinicId: string) {
    const patient = await this.patientRepo.findOne({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    if (patient.clinicId !== clinicId) throw new ForbiddenException();

    // Fetch last prescription for the fast-prescription flow
    const lastPrescription = await this.patientRepo.manager
      .getRepository('prescriptions')
      .createQueryBuilder('rx')
      .where('rx.patient_id = :id AND rx.clinic_id = :clinicId', { id, clinicId })
      .orderBy('rx.created_at', 'DESC')
      .limit(1)
      .getRawOne()
      .catch(() => null);

    return { ...patient, lastPrescription: lastPrescription ?? null };
  }

  async update(id: string, clinicId: string, dto: UpdatePatientDto): Promise<Patient> {
    const patient = await this.patientRepo.findOne({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    if (patient.clinicId !== clinicId) throw new ForbiddenException();
    Object.assign(patient, dto);
    return this.patientRepo.save(patient);
  }

  async getHistory(id: string, clinicId: string) {
    const patient = await this.patientRepo.findOne({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    if (patient.clinicId !== clinicId) throw new ForbiddenException();

    // Return appointments and prescriptions sorted chronologically
    const appointments = await this.patientRepo.manager.query(
      `SELECT id, scheduled_at, status, notes, created_at, 'appointment' as type
       FROM appointments WHERE patient_id = $1 AND clinic_id = $2`,
      [id, clinicId],
    );
    const prescriptions = await this.patientRepo.manager.query(
      `SELECT id, clinical_notes, medicines, pdf_url, follow_up_date, created_at, 'prescription' as type
       FROM prescriptions WHERE patient_id = $1 AND clinic_id = $2`,
      [id, clinicId],
    );

    const history = [...appointments, ...prescriptions].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
    return history;
  }

  async refreshChronicTag(patientId: string): Promise<void> {
    const result = await this.patientRepo.manager.query(
      `SELECT COUNT(*) as count FROM appointments WHERE patient_id = $1 AND status = 'completed'`,
      [patientId],
    );
    const count = parseInt(result[0].count, 10);
    if (count >= 3) {
      await this.patientRepo.update(patientId, { isChronic: true });
    }
  }
}
