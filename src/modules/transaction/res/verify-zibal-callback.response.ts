import { ApiProperty, OmitType } from '@nestjs/swagger';
import { getBaseOkResponseSchema, getNormalErrorResponse } from '@/common/swagger';
import { PaymentStatus } from '@/modules/payment/enums';
import type { ZibalCallbackStatus } from '@/types';
import { ZibalCallbackData } from './zibal-callback.response';

const path = 'transactions';
const callbackMessage = 'Payment result checked.';

class ZibalCallbackResult {
  @ApiProperty({ example: callbackMessage })
  message: string;

  @ApiProperty({ type: ZibalCallbackData })
  data: ZibalCallbackData;
}

export class ZibalCallbackResponse extends OmitType(
  getBaseOkResponseSchema<ZibalCallbackStatus>({
    path,
    response: {
      message: callbackMessage,
      data: { status: PaymentStatus.SUCCESS },
    },
  }),
  ['response'] as const,
) {
  @ApiProperty({ type: ZibalCallbackResult })
  response: ZibalCallbackResult;
}

export class ZibalCallbackBadRequestResponse extends getNormalErrorResponse({
  path,
  statusCode: 400,
  message: 'Invalid payment tracking ID.',
  error: 'Invalid Payment Tracking ID',
}) {}

export class ZibalCallbackNotFoundResponse extends getNormalErrorResponse({
  path,
  statusCode: 404,
  message: 'Payment transaction not found.',
  error: 'Transaction Not Found',
}) {}

export class ZibalCallbackConflictResponse extends getNormalErrorResponse({
  path,
  statusCode: 409,
  message: 'Payment tracking ID is ambiguous.',
  error: 'Ambiguous Payment Tracking ID',
}) {}

export class ZibalCallbackBadGatewayResponse extends getNormalErrorResponse({
  path,
  statusCode: 502,
  message: 'Could not check the payment with Zibal.',
  error: 'Zibal Request Failed',
}) {}

export class ZibalCallbackInternalServerErrorResponse extends getNormalErrorResponse({
  path,
  statusCode: 500,
  message: 'Internal server error.',
  error: 'Internal Server Error',
}) {}
