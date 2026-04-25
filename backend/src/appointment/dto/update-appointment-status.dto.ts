import { IsIn } from 'class-validator';

export class UpdateAppointmentStatusDto {
  @IsIn(['completed', 'cancelled'])
  status: 'completed' | 'cancelled';
}
