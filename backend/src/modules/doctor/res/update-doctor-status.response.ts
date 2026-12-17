import { getBaseOkResponseSchema, getNormalErrorResponse, getValidationErrorResponse } from '@/common/swagger';
import type { DoctorResponse } from '@/types';
import { doctorResponseSchema } from './doctor.response';

const path = 'doctors/:id/status';

export class UpdateDoctorStatusResponse extends getBaseOkResponseSchema<DoctorResponse>({
  path,
  response: { message: 'Doctor status updated successfully.', data: doctorResponseSchema },
}) {}

export class UpdateDoctorStatusBadRequestResponse extends getValidationErrorResponse({
  path,
  errors: [{ field: 'status', error: 'status must be one of the following values: ACTIVE, INACTIVE' }],
}) {}

export class UpdateDoctorStatusNotFoundResponse extends getNormalErrorResponse({
  message: 'Doctor not found in database.',
  error: 'Doctor Not Found',
  path,
  statusCode: 404,
}) {}
