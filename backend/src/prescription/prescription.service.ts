import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import * as PDFDocument from 'pdfkit';
import { Prescription } from './prescription.entity';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { StorageProvider, STORAGE_PROVIDER } from '../storage/storage.provider';

@Injectable()
export class PrescriptionService {
  constructor(
    @InjectRepository(Prescription) private prescriptionRepo: Repository<Prescription>,
    @Inject(STORAGE_PROVIDER) private storageProvider: StorageProvider,
    private dataSource: DataSource,
  ) {}

  async create(clinicId: string, doctorId: string, dto: CreatePrescriptionDto) {
    let appointmentId = dto.appointmentId;
    let patientId: string;

    if (appointmentId) {
      // Verify appointment belongs to this clinic
      const apptRows = await this.dataSource.query(
        `SELECT id, patient_id, clinic_id FROM appointments WHERE id = $1`,
        [appointmentId],
      );
      if (!apptRows.length) throw new NotFoundException('Appointment not found');
      if (apptRows[0].clinic_id !== clinicId) throw new ForbiddenException();
      patientId = apptRows[0].patient_id;
    } else if (dto.patientId) {
      // Walk-in: patientId provided directly, auto-create a minimal appointment
      const patientRows = await this.dataSource.query(
        `SELECT id, clinic_id FROM patients WHERE id = $1`,
        [dto.patientId],
      );
      if (!patientRows.length) throw new NotFoundException('Patient not found');
      if (patientRows[0].clinic_id !== clinicId) throw new ForbiddenException();
      patientId = dto.patientId;

      // Auto-create a walk-in appointment (completed immediately)
      const apptResult = await this.dataSource.query(
        `INSERT INTO appointments (clinic_id, patient_id, doctor_id, scheduled_at, status, notes)
         VALUES ($1, $2, $3, NOW(), 'completed', 'Walk-in consultation')
         RETURNING id`,
        [clinicId, patientId, doctorId],
      );
      appointmentId = apptResult[0].id;
    } else {
      throw new BadRequestException('Either appointmentId or patientId is required');
    }

    let medicines = dto.medicines;

    // Copy medicines from a previous prescription if requested
    if (dto.copyFromPrescriptionId) {
      const source = await this.prescriptionRepo.findOne({
        where: { id: dto.copyFromPrescriptionId },
      });
      if (!source) throw new NotFoundException('Source prescription not found');
      if (source.clinicId !== clinicId) throw new ForbiddenException();
      medicines = source.medicines;
    }

    const prescription = this.prescriptionRepo.create({
      clinicId,
      appointmentId,
      patientId,
      doctorId,
      clinicalNotes: dto.clinicalNotes ?? null,
      medicines,
      followUpDate: dto.followUpDate ?? null,
    });

    const saved = await this.prescriptionRepo.save(prescription);

    // Create follow-up record in the same request if followUpDate is provided
    let followUp = null;
    if (dto.followUpDate) {
      const followUpResult = await this.dataSource.query(
        `INSERT INTO follow_ups (clinic_id, patient_id, prescription_id, scheduled_date, status)
         VALUES ($1, $2, $3, $4, 'pending') RETURNING *`,
        [clinicId, patientId, saved.id, dto.followUpDate],
      );
      followUp = followUpResult[0];
    }

    return { prescription: saved, followUp };
  }

  async generatePdf(id: string, clinicId: string): Promise<Buffer> {
    const prescription = await this.prescriptionRepo.findOne({
      where: { id },
      relations: ['clinic', 'patient', 'doctor'],
    });
    if (!prescription) throw new NotFoundException('Prescription not found');
    if (prescription.clinicId !== clinicId) throw new ForbiddenException();

    // Return cached PDF if already generated
    if (prescription.pdfUrl) {
      // Re-generate for download (URL may be local path)
    }

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', async () => {
        const pdfBuffer = Buffer.concat(chunks);
        const key = `prescriptions/${clinicId}/${id}.pdf`;

        try {
          const pdfUrl = await this.storageProvider.upload(key, pdfBuffer, 'application/pdf');
          await this.prescriptionRepo.update(id, { pdfUrl });
          resolve(pdfBuffer);
        } catch (err) {
          reject(err);
        }
      });
      doc.on('error', reject);

      const clinicName = prescription.clinic?.name ?? 'Clinic';
      const doctorName = prescription.doctor?.email ?? 'Doctor';
      const patientName = prescription.patient?.fullName ?? 'Patient';
      const date = new Date(prescription.createdAt).toLocaleDateString('en-IN');

      doc.fontSize(20).text(clinicName, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Doctor: ${doctorName}`);
      doc.text(`Patient: ${patientName}`);
      doc.text(`Date: ${date}`);
      doc.moveDown();

      if (prescription.clinicalNotes) {
        doc.fontSize(14).text('Clinical Notes');
        doc.fontSize(12).text(prescription.clinicalNotes);
        doc.moveDown();
      }

      doc.fontSize(14).text('Medicines');
      doc.moveDown(0.3);
      prescription.medicines.forEach((med, i) => {
        doc.fontSize(12).text(
          `${i + 1}. ${med.name} — ${med.dosage}, ${med.frequency}, ${med.duration}`,
        );
      });

      doc.end();
    });
  }

  async findOne(id: string, clinicId: string): Promise<Prescription> {
    const prescription = await this.prescriptionRepo.findOne({ where: { id } });
    if (!prescription) throw new NotFoundException('Prescription not found');
    if (prescription.clinicId !== clinicId) throw new ForbiddenException();
    return prescription;
  }
}
