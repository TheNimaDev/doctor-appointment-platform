import { ApiProperty } from '@nestjs/swagger';
import { Equals } from 'class-validator';

export class CreateTransactionDto {
  @ApiProperty({ enum: ['zibal'] })
  @Equals('zibal')
  gateway: 'zibal';
}
