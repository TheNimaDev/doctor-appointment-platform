import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBadGatewayResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import * as TransactionRes from '../res';
import * as TransactionDto from '../dto';
import { Permission, PERMISSIONS } from '@/common';

export const ZibalCallbackDecorators = () => {
  return applyDecorators(
    ApiOperation({ summary: 'Check the result of a Zibal payment attempt' }),
    ApiQuery({
      name: 'trackId',
      required: true,
      description: 'Zibal tracking ID as a decimal string without leading zeros. Maximum value: 9007199254740991.',
      schema: { type: 'string', pattern: '^[1-9]\\d{0,15}$', minLength: 1, maxLength: 16, example: '1234567890' },
    }),
    ApiOkResponse({ type: TransactionRes.ZibalCallbackResponse }),
    ApiBadRequestResponse({ type: TransactionRes.ZibalCallbackBadRequestResponse }),
    ApiNotFoundResponse({ type: TransactionRes.ZibalCallbackNotFoundResponse }),
    ApiConflictResponse({ type: TransactionRes.ZibalCallbackConflictResponse }),
    ApiBadGatewayResponse({ type: TransactionRes.ZibalCallbackBadGatewayResponse }),
    ApiInternalServerErrorResponse({ type: TransactionRes.ZibalCallbackInternalServerErrorResponse }),
  );
};

export const CreateTransactionDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.CREATED),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'paymentId',
      description: 'Payment ID',
      type: String,
      format: 'uuid',
      example: '4c6e8f1a-3d5b-4f7c-9a2e-1b3d5f7c9e0a',
    }),
    ApiBody({
      type: TransactionDto.CreateTransactionDto,
    }),
    ApiCreatedResponse({
      type: TransactionRes.CreateTransactionResponse,
    }),
    ApiBadRequestResponse({
      type: TransactionRes.CreateTransactionBadRequestResponse,
    }),
    ApiNotFoundResponse({
      type: TransactionRes.CreateTransactionNotFoundResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.TRANSACTION_CREATE],
      ownership: 'owner',
      resource: 'payment',
      resourceIdParam: 'paymentId',
    }),
  );
};
