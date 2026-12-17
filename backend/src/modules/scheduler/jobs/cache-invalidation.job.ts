import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '@/modules/database/database.service';
import { RedisService } from '@/modules/redis';
import { CacheInvalidationOutbox } from '@/modules/redis/entities/cache-invalidation-outbox.entity';

const batchSize = 20;

@Injectable()
export class CacheInvalidationJob {
  private readonly logger = new Logger(CacheInvalidationJob.name);

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly redisService: RedisService,
  ) {}

  async drain(): Promise<void> {
    for (let index = 0; index < batchSize; index += 1) {
      const published = await this.databaseService.dataSource.transaction('READ COMMITTED', async (manager) => {
        const repository = manager.getRepository(CacheInvalidationOutbox);
        const entry = await repository
          .createQueryBuilder('entry')
          .where('entry.availableAt <= CURRENT_TIMESTAMP(3)')
          .orderBy('entry.availableAt', 'ASC')
          .addOrderBy('entry.id', 'ASC')
          .limit(1)
          .setLock('pessimistic_write')
          .setOnLocked('skip_locked')
          .getOne();
        if (!entry) return false;

        try {
          await this.redisService.appendInvalidationEvent(entry.event);
        } catch {
          const attempts = Math.min(entry.attempts + 1, 8);
          const delay = Math.min(300, 2 ** attempts);
          await repository.update(entry.id, {
            attempts,
            availableAt: () => `DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL ${delay} SECOND)`,
          });
          this.logger.warn(`Could not publish cache invalidation ${entry.id}. Retrying in ${delay}s.`);
          return false;
        }

        await repository.delete(entry.id);
        return true;
      });

      if (!published) return;
    }
  }
}
