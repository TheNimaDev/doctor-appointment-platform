import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { Context, Permission, PERMISSIONS, Public } from '@/common';
import * as DoctorRes from '../res';
import * as DoctorDto from '../dto';
import { DoctorStatus } from '../enums';

export const CreateDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.CREATED),
    ApiBearerAuth('accessToken'),
    ApiBody({ type: DoctorDto.CreateDoctorDto }),
    ApiCreatedResponse({ type: DoctorRes.CreateDoctorResponse }),
    ApiBadRequestResponse({ type: DoctorRes.CreateDoctorBadRequestResponse }),
    ApiConflictResponse({ type: DoctorRes.CreateDoctorConflictResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_CREATE],
    }),
  );
};

export const FindDoctorsDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    Public(),
    ApiOkResponse({ type: DoctorRes.FindDoctorsResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_READ],
    }),
  );
};

export const FindMyDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    Context('doctor'),
    ApiOkResponse({ type: DoctorRes.FindMyDoctorResponse }),
    ApiNotFoundResponse({ type: DoctorRes.FindMyDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_READ],
    }),
  );
};

export const FindDoctorsWithAllStatusDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiQuery({ name: 'status', required: false, enum: DoctorStatus }),
    ApiOkResponse({ type: DoctorRes.FindDoctorsWithAllStatusResponse }),
    ApiBadRequestResponse({ type: DoctorRes.FindDoctorsWithAllStatusBadRequestResponse }),
    Permission({
      permissions: [PERMISSIONS.OWNER_ALL],
    }),
  );
};

export const FindDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    Public(),
    ApiParam({
      name: 'id',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '7f8c4f2e-9f6c-4f2d-8d13-2a4f8c9b7e61',
    }),
    ApiOkResponse({ type: DoctorRes.FindDoctorResponse }),
    ApiNotFoundResponse({ type: DoctorRes.FindDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_READ],
    }),
  );
};

export const FindDoctorWithAllStatusDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'id',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '7f8c4f2e-9f6c-4f2d-8d13-2a4f8c9b7e61',
    }),
    ApiOkResponse({ type: DoctorRes.FindDoctorWithAllStatusResponse }),
    ApiNotFoundResponse({ type: DoctorRes.FindDoctorWithAllStatusNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.OWNER_ALL],
    }),
  );
};

export const UpdateMyDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    Context('doctor'),
    ApiBody({ type: DoctorDto.UpdateDoctorDto }),
    ApiOkResponse({ type: DoctorRes.UpdateMyDoctorResponse }),
    ApiBadRequestResponse({ type: DoctorRes.UpdateMyDoctorBadRequestResponse }),
    ApiNotFoundResponse({ type: DoctorRes.UpdateMyDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_UPDATE],
    }),
  );
};

export const UpdateDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'id',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '7f8c4f2e-9f6c-4f2d-8d13-2a4f8c9b7e61',
    }),
    ApiBody({ type: DoctorDto.UpdateDoctorDto }),
    ApiOkResponse({ type: DoctorRes.UpdateDoctorResponse }),
    ApiBadRequestResponse({ type: DoctorRes.UpdateDoctorBadRequestResponse }),
    ApiConflictResponse({ type: DoctorRes.UpdateDoctorConflictResponse }),
    ApiNotFoundResponse({ type: DoctorRes.UpdateDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.OWNER_ALL],
    }),
  );
};

export const UpdateDoctorStatusDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'id',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '7f8c4f2e-9f6c-4f2d-8d13-2a4f8c9b7e61',
    }),
    ApiBody({ type: DoctorDto.UpdateDoctorStatusDto }),
    ApiOkResponse({ type: DoctorRes.UpdateDoctorStatusResponse }),
    ApiBadRequestResponse({ type: DoctorRes.UpdateDoctorStatusBadRequestResponse }),
    ApiNotFoundResponse({ type: DoctorRes.UpdateDoctorStatusNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.OWNER_ALL],
    }),
  );
};

export const DeleteMyDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    Context('doctor'),
    ApiOkResponse({ type: DoctorRes.DeleteMyDoctorResponse }),
    ApiNotFoundResponse({ type: DoctorRes.DeleteMyDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.DOCTOR_DELETE],
    }),
  );
};

export const DeleteDoctorDecorators = () => {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth('accessToken'),
    ApiParam({
      name: 'id',
      description: 'Doctor ID',
      type: String,
      format: 'uuid',
      example: '7f8c4f2e-9f6c-4f2d-8d13-2a4f8c9b7e61',
    }),
    ApiOkResponse({ type: DoctorRes.DeleteDoctorResponse }),
    ApiNotFoundResponse({ type: DoctorRes.DeleteDoctorNotFoundResponse }),
    Permission({
      permissions: [PERMISSIONS.OWNER_ALL],
    }),
  );
};
