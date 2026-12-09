import { ApiProperty } from '@nestjs/swagger';
import { PaymentStatus } from '@/modules/payment/enums';
import type { ZibalCallbackStatus } from '@/types';

export class ZibalCallbackData implements ZibalCallbackStatus {
  @ApiProperty({
    enum: [...Object.values(PaymentStatus), 'REFUNDING', 'REVERSED'],
    example: PaymentStatus.SUCCESS,
  })
  status: ZibalCallbackStatus['status'];
}
