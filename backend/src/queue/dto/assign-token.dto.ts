import { IsString, IsOptional, Matches } from 'class-validator';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export class AssignTokenDto {
  @IsString()
  patientName: string;

  @IsOptional()
  @Matches(E164_REGEX, { message: 'phone must be a valid E.164 phone number' })
  phone?: string;
}
