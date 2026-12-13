import { getBaseOkResponseSchema, getNormalErrorResponse, getValidationErrorResponse } from '@/common/swagger';
import type { AppointmentReservationResponse } from '@/types';
import { appointmentResponseSchema } from './appointment.response';

const path = 'appointments';

export class ReserveAppointmentResponse extends getBaseOkResponseSchema<AppointmentReservationResponse>({
  path,
  create: true,
  response: {
    message: 'Appointment reserved successfully.',
    data: {
      ...appointmentResponseSchema,
      paymentId: '4c6e8f1a-3d5b-4f7c-9a2e-1b3d5f7c9e0a',
    },
  },
}) {}

export class ReserveAppointmentBadRequestResponse extends getValidationErrorResponse({
  path,
  errors: [
    {
      field: 'timeSlotId',
      error: 'Time slot ID must be a valid UUID.',
    },
  ],
}) {}

export class ReserveAppointmentConflictResponse extends getNormalErrorResponse({
  message: 'Time slot is no longer available.',
  error: 'Time Slot Not Available',
  path,
  statusCode: 409,
}) {}
