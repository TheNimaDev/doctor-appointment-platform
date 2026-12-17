import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { concatWith, defer, EMPTY, ignoreElements, Observable } from 'rxjs';
import { RedisKey } from '@/lib/utils/redis-key';
import { RedisService } from '@/modules/redis';
import type { BaseException, CacheEvictOptions } from '@/types';
import { CACHE_EVICT_METADATA } from '../decorators/cache-evict.decorator';

@Injectable()
export class CacheEvictInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheEvictInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    const options = this.reflector.get<CacheEvictOptions[]>(CACHE_EVICT_METADATA, context.getHandler());
    if (!options?.length || context.getType() !== 'http') return next.handle();

    return next.handle().pipe(
      concatWith(
        defer(() => {
          const { statusCode } = context.switchToHttp().getResponse<Response>();
          return statusCode >= 200 && statusCode < 300 ? this.evict(context, options) : EMPTY;
        }).pipe(ignoreElements()),
      ),
    );
  }

  private async evict(context: ExecutionContext, options: CacheEvictOptions[]): Promise<void> {
    let failed = false;
    for (const option of options) {
      try {
        await this.deleteMatching(context, option);
      } catch {
        failed = true;
        this.logger.error(
          `Cache eviction failed after ${context.getClass().name}.${context.getHandler().name} succeeded (${option.mode}).`,
        );
      }
    }

    if (failed) {
      throw new ServiceUnavailableException({
        message: 'The operation succeeded, but cached data could not be invalidated.',
        error: 'Cache Invalidation Failed',
      } as BaseException);
    }
  }

  private async deleteMatching(context: ExecutionContext, option: CacheEvictOptions): Promise<void> {
    if (option.mode === 'resource') {
      const event = RedisKey.resolveResourceInvalidation(context, option);
      await this.redisService.appendInvalidationEvent(event);
      await this.cleanupPrefix(
        RedisKey.resourcePrefix(event.resource),
        RedisKey.resourceInvalidationMatcher(event),
      );
      return;
    }

    const key = option.mode === 'key' ? option.key : option.prefix;
    if (!key.startsWith('app:') || key.length <= 'app:'.length) {
      throw new Error('Cache eviction requires a key or prefix in the app namespace.');
    }

    if (option.mode === 'key') {
      await this.redisService.invalidateCacheKey(option);
      return;
    }

    await this.redisService.appendInvalidationEvent(option);
    await this.cleanupPrefix(option.prefix);
  }

  private async cleanupPrefix(prefix: string, matches?: (key: string) => boolean): Promise<void> {
    try {
      await this.redisService.deletePrefix(prefix, matches);
    } catch {
      this.logger.warn('Physical cache cleanup failed after the invalidation event was recorded.');
    }
  }
}
