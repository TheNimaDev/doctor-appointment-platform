import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ClinicStatus } from '../enums';

const allowedStatuses = [ClinicStatus.ACTIVE, ClinicStatus.INACTIVE] as const;

export class UpdateClinicStatusDto {
  @ApiProperty({ enum: allowedStatuses })
  @IsIn(allowedStatuses)
  status: (typeof allowedStatuses)[number];
}
