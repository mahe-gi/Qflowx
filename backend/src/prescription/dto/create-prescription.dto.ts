import { IsUUID, IsOptional, IsString, IsArray, IsDateString } from 'class-validator';

export class CreatePrescriptionDto {
  @IsOptional()
  @IsUUID()
  appointmentId?: string;

  @IsOptional()
  @IsUUID()
  patientId?: string;

  @IsOptional()
  @IsString()
  clinicalNotes?: string;

  @IsArray()
  medicines: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;

  @IsOptional()
  @IsUUID()
  copyFromPrescriptionId?: string;

  @IsOptional()
  @IsDateString()
  followUpDate?: string;
}
