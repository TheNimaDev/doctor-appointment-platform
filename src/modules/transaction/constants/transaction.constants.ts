import { PaymentStatus } from '@/modules/payment/enums';
import type { ZibalCallbackStatus } from '@/types';

export const ZIBAL_VERIFY_RESULTS = {
  ALREADY_VERIFIED: 201,
  UNPAID_OR_FAILED: 202,
} as const;

export const ZIBAL_PENDING_STATUSES = new Set([-1, 2]);
export const ZIBAL_FAILED_STATUSES = new Set([3]);
export const ZIBAL_REFUND_AND_REVERSAL_STATUSES = new Map<number, ZibalCallbackStatus>([
  [15, { status: PaymentStatus.REFUNDED }],
  [16, { status: 'REFUNDING' }],
  [18, { status: 'REVERSED' }],
]);
