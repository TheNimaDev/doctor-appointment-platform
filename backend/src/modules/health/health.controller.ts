import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '@/common';
import type { ApiResponse } from '@/types';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  @SkipThrottle()
  async check(): Promise<ApiResponse<{ status: 'ok' }>> {
    await this.healthService.checkDatabase();

    return {
      message: 'Health check succeeded.',
      data: { status: 'ok' },
    };
  }
}
