import { getBaseOkResponseSchema, getNormalErrorResponse, getValidationErrorResponse } from '@/common/swagger';
import type { ClinicResponse } from '@/types';
import { clinicResponseSchema } from './clinic.response';

const path = 'clinics/:id/status';

export class UpdateClinicStatusResponse extends getBaseOkResponseSchema<ClinicResponse>({
  path,
  response: { message: 'Clinic status updated successfully.', data: clinicResponseSchema },
}) {}

export class UpdateClinicStatusBadRequestResponse extends getValidationErrorResponse({
  path,
  errors: [{ field: 'status', error: 'status must be one of the following values: ACTIVE, INACTIVE' }],
}) {}

export class UpdateClinicStatusNotFoundResponse extends getNormalErrorResponse({
  message: 'Clinic not found in database.',
  error: 'Clinic Not Found',
  path,
  statusCode: 404,
}) {}
