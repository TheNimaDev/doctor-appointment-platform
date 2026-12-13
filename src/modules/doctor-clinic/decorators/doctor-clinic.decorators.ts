import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common';
import { Context, Permission, PERMISSIONS } from '@/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
} from '@nestjs/swagger';
import * as DoctorClinicRes from '../res';

export const CreateDoctorClinicDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.CREATED),
    ApiBearerAuth('accessToken'),
    Context('clinic'),
    ApiParam({
      name: 'doctorId',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '4c6e8f1a-3d5b-4f7c-9a2e-1b3d5f7c9e0a',
    }),
    ApiCreatedResponse({
      type: DoctorClinicRes.CreateDoctorClinicResponse,
    }),
    ApiConflictResponse({
      type: DoctorClinicRes.CreateDoctorClinicConflictResponse,
    }),
    ApiNotFoundResponse({
      type: DoctorClinicRes.CreateDoctorClinicNotFoundResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_CREATE],
    }),
  );
};

export const FindDoctorClinicsByDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'doctorId',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '4c6e8f1a-3d5b-4f7c-9a2e-1b3d5f7c9e0a',
    }),
    ApiOkResponse({
      type: DoctorClinicRes.FindDoctorClinicsByDoctorResponse,
    }),
    ApiNotFoundResponse({
      type: DoctorClinicRes.FindDoctorClinicsByDoctorNotFoundResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_READ],
    }),
  );
};

export const FindDoctorClinicsByClinicDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'clinicId',
      description: 'Clinic ID',
      type: String,
      format: 'uuid',
      example: '2b4d7e9a-1c3f-4b5d-8e7f-9a1b2c3d4e5f',
    }),
    ApiOkResponse({
      type: DoctorClinicRes.FindDoctorClinicsByClinicResponse,
    }),
    ApiNotFoundResponse({
      type: DoctorClinicRes.FindDoctorClinicsByClinicNotFoundResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_READ],
    }),
  );
};

export const FindMyClinicDoctorsDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    Context('clinic'),
    ApiOkResponse({
      type: DoctorClinicRes.FindMyClinicDoctorsResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_READ],
    }),
  );
};

export const FindMyDoctorClinicsDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    Context('doctor'),
    ApiOkResponse({
      type: DoctorClinicRes.FindMyDoctorClinicsResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_READ],
    }),
  );
};

export const DeleteDoctorClinicDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'id',
      description: 'Doctor-clinic relation ID',
      type: String,
      format: 'uuid',
      example: '4c6e8f1a-3d5b-4f7c-9a2e-1b3d5f7c9e0a',
    }),
    ApiOkResponse({
      type: DoctorClinicRes.DeleteDoctorClinicResponse,
    }),
    ApiNotFoundResponse({
      type: DoctorClinicRes.DeleteDoctorClinicNotFoundResponse,
    }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CLINIC_DELETE],
      ownership: 'clinic',
      resource: 'doctor-clinic',
    }),
  );
};
