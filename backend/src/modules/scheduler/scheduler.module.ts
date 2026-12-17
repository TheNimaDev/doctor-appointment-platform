import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { AppointmentJob, TimeSlotJob } from './jobs';
import { DoctorModule } from '@/modules/doctor';
import { TimeSlotModule } from '@/modules/time-slot';
import { AppointmentModule } from '@/modules/appointment';
import { RedisModule } from '@/modules/redis';
import { CacheInvalidationJob } from './jobs/cache-invalidation.job';

@Module({
  providers: [SchedulerService, TimeSlotJob, AppointmentJob, CacheInvalidationJob],
  imports: [DoctorModule, TimeSlotModule, AppointmentModule, RedisModule],
})
export class SchedulerModule {}
