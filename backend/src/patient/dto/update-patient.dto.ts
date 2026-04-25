import { IsString, IsOptional, IsInt, Min, Matches } from 'class-validator';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export class UpdatePatientDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  age?: number;

  @IsOptional()
  @Matches(E164_REGEX, { message: 'phone must be a valid E.164 phone number' })
  phone?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  medicalHistory?: string;
}
