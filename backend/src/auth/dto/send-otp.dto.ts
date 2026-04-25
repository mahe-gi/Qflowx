import { IsString, Matches } from 'class-validator';

export class SendOtpDto {
  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'phone must be a valid phone number' })
  phone: string;

  // Optional clinic name — only needed when creating a new clinic via OTP
  @IsString({ each: false })
  clinicName?: string;
}
