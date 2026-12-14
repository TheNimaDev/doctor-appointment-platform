import { BadRequestException, ValidationPipeOptions } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import type { ValidationFieldError } from '@/types';

function flattenValidationErrors(errors: ValidationError[], parentPath = ''): ValidationFieldError[] {
  const result: ValidationFieldError[] = [];

  for (const error of errors) {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;

    if (error.constraints) {
      for (const message of Object.values(error.constraints)) {
        result.push({
          field,
          error: message,
        });
      }
    }

    if (error.children?.length) {
      result.push(...flattenValidationErrors(error.children, field));
    }
  }

  return result;
}

export const validationPipeOptions: ValidationPipeOptions = {
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory: (errors: ValidationError[]) =>
    new BadRequestException({
      message: 'Validation failed.',
      error: 'Bad Request',
      errors: flattenValidationErrors(errors),
    }),
};
