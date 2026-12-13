import { Equals } from 'class-validator';

export class CreateTransactionDto {
  @Equals('zibal')
  gateway: 'zibal';
}
