import { IsEnum, IsOptional } from 'class-validator';
import { AppointmentStatus } from '../enums';

export class FindAppointmentDto {
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;
}
