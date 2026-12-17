import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DoctorStatus } from '../enums';

const allowedStatuses = [DoctorStatus.ACTIVE, DoctorStatus.INACTIVE] as const;

export class UpdateDoctorStatusDto {
  @ApiProperty({ enum: allowedStatuses })
  @IsIn(allowedStatuses)
  status: (typeof allowedStatuses)[number];
}
