import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from '@/modules/database/database.service';

@Injectable()
export class HealthService {
  constructor(private readonly databaseService: DatabaseService) {}

  async checkDatabase(): Promise<void> {
    try {
      await this.databaseService.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('Database is unavailable.');
    }
  }
}
