import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { catchError, concatWith, defer, EMPTY, ignoreElements, Observable, of, switchMap, tap } from 'rxjs';
import { RedisKey } from '@/lib/utils/redis-key';
import { RedisService } from '@/modules/redis';
import type { CacheableOptions, CacheInvalidationPosition } from '@/types';
import { CACHEABLE_METADATA } from '../decorators/cacheable.decorator';

@Injectable()
export class CacheableInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    const options = this.reflector.get<CacheableOptions>(CACHEABLE_METADATA, context.getHandler());
    if (!options || context.getType() !== 'http' || !Number.isSafeInteger(options.ttl) || options.ttl <= 0) {
      return next.handle();
    }
    if (context.switchToHttp().getRequest<Request>().method !== 'GET') return next.handle();

    const key = RedisKey.keyPrefix(context, options);
    if (key === null) return next.handle();

    return defer(() => this.redisService.readCacheHit(key)).pipe(
      switchMap((cached) => {
        if (cached !== null) {
          try {
            if (!cached.events.some((event) => RedisKey.matchesInvalidationEvent(key, event))) {
              return of(JSON.parse(cached.payload) as unknown);
            }
          } catch {
            // Treat unreadable entries as cache misses.
          }
        }

        return defer(() => this.redisService.getInvalidationPosition()).pipe(
          catchError(() => of(null)),
          switchMap((position) => this.handleMiss(context, next, key, options.ttl, position)),
        );
      }),
    );
  }

  private handleMiss(
    context: ExecutionContext,
    next: CallHandler<unknown>,
    key: string,
    ttl: number,
    position: CacheInvalidationPosition | null,
  ): Observable<unknown> {
    if (!position) return next.handle();

    let response: unknown;
    let emissions = 0;

    return next.handle().pipe(
      tap((value) => {
        response = value;
        emissions += 1;
      }),
      concatWith(
        defer(() => {
          const outgoing = context.switchToHttp().getResponse<Response>();
          if (
            emissions !== 1 ||
            outgoing.statusCode !== 200 ||
            outgoing.headersSent ||
            outgoing.hasHeader('Set-Cookie') ||
            response instanceof StreamableFile
          ) {
            return EMPTY;
          }

          let serialized: string | undefined;
          try {
            serialized = JSON.stringify(response);
          } catch {
            return EMPTY;
          }

          return serialized === undefined ? EMPTY : this.storeMiss(key, serialized, ttl, position);
        }).pipe(ignoreElements()),
      ),
    );
  }

  private async storeMiss(key: string, payload: string, ttl: number, start: CacheInvalidationPosition): Promise<void> {
    try {
      if (await this.redisService.setCacheIfCurrent(key, payload, ttl, start)) return;

      const history = await this.redisService.readInvalidationHistory(start);
      if (!history || history.events.some((event) => RedisKey.matchesInvalidationEvent(key, event))) return;
      await this.redisService.setCacheIfCurrent(key, payload, ttl, history.position);
    } catch {
      // The response can still be returned when cache storage fails or is unconfirmed.
    }
  }
}
