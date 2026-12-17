import { MiddlewareConsumer, Module, NestModule, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Modules from '@/modules';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import {
  AccessTokenGuard,
  CacheEvictInterceptor,
  CacheableInterceptor,
  ClientInfoMiddleware,
  ContextGuard,
  OwnershipGuard,
  PermissionsGuard,
  ResponseInterceptor,
} from '@/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { HttpExceptionFilter } from '@/common/';
import { throttlerConfig } from './lib';

import { validationPipeOptions } from './lib/config/validation.config';

@Module({
  imports: [
    // Load environment configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Configure event emitter
    EventEmitterModule.forRoot(),

    // Initialize task scheduling
    ScheduleModule.forRoot(),

    // Throttler module - Rate limiting
    ThrottlerModule.forRoot(throttlerConfig),

    // Application modules
    Modules.DatabaseModule,
    Modules.HealthModule,
    Modules.UserModule,
    Modules.AuthModule,
    Modules.EmailModule,
    Modules.MailModule,
    Modules.RefreshTokenModule,
    Modules.SessionModule,
    Modules.DoctorModule,
    Modules.SpecialtyModule,
    Modules.DoctorSpecialtyModule,
    Modules.ClinicModule,
    Modules.RoleModule,
    Modules.PermissionModule,
    Modules.RolePermissionModule,
    Modules.UserRoleModule,
    Modules.DoctorScheduleModule,
    Modules.TimeSlotModule,
    Modules.AppointmentModule,
    Modules.SchedulerModule,
    Modules.DoctorClinicModule,
    Modules.PatientModule,
    Modules.MedicalRecordModule,
    Modules.PrescriptionModule,
    Modules.PaymentModule,
    Modules.TransactionModule,
    Modules.HttpModule,
    Modules.RedisModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe(validationPipeOptions),
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheableInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheEvictInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: AccessTokenGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: OwnershipGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ContextGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ClientInfoMiddleware).forRoutes('*');
  }
}
