import { IsOptional, IsString, Matches } from 'class-validator';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export class UpdateClinicDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @Matches(E164_REGEX, { message: 'phone must be a valid E.164 phone number' })
  phone?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;

  @IsOptional()
  workingHours?: Record<string, unknown>;
}
