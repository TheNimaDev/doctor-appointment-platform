import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import type { CacheInvalidationEvent, CacheInvalidationPosition } from '@/types';
import {
  INVALIDATION_HIT_HISTORY_LIMIT,
  INVALIDATION_STREAM_CAPACITY,
  INVALIDATION_STREAM_KEY,
  INVALIDATION_STREAM_SCRIPT,
  READ_CACHE_HIT_SCRIPT,
  READ_CACHE_MISS_HISTORY_SCRIPT,
  SET_CACHE_IF_CURRENT_SCRIPT,
} from './invalidation-stream.script';

const scanBatchSize = 100;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;
  private readonly keyNamespace: string;
  private readonly logger = new Logger(RedisService.name);
  private connection?: Promise<void>;
  private unavailableLogged = false;

  constructor(configService: ConfigService) {
    const database = configService.get<string>('REDIS_DB')?.trim();
    const prefix = configService.get<string>('REDIS_KEY_PREFIX')?.trim();
    const url = new URL(configService.get<string>('REDIS_URL', 'redis://127.0.0.1:6379'));
    const legacyPrefix = url.searchParams.get('keyPrefix') ?? '';
    this.keyNamespace = prefix && !prefix.endsWith(':') ? prefix + ':' : prefix || legacyPrefix;
    url.searchParams.delete('keyPrefix');
    if (database) {
      if (!/^\d+$/.test(database) || !Number.isSafeInteger(Number(database))) {
        throw new Error('REDIS_DB must be a non-negative integer.');
      }
      url.pathname = '/' + database;
      url.searchParams.delete('db');
    }

    this.client = new Redis(url.toString(), {
      lazyConnect: true,
      enableOfflineQueue: false,
      enableReadyCheck: false,
      autoResendUnfulfilledCommands: false,
      connectTimeout: 500,
      commandTimeout: 500,
      maxRetriesPerRequest: 0,
      retryStrategy: (attempt) => Math.min(attempt * 250, 5000),
    });

    this.client.on('error', () => this.logUnavailable());
    this.client.on('ready', () => {
      this.unavailableLogged = false;
    });
  }

  async get(key: string): Promise<string | null> {
    if (!(await this.isReady())) return null;

    try {
      return await this.client.get(this.keyNamespace + key);
    } catch {
      this.logUnavailable();
      return null;
    }
  }

  async set(key: string, value: string, ttl: number): Promise<void> {
    if (!(await this.isReady())) return;

    try {
      await this.client.set(this.keyNamespace + key, value, 'PX', ttl);
    } catch {
      this.logUnavailable();
    }
  }

  async readCacheHit(key: string): Promise<{ payload: string; events: string[] } | null> {
    if (!(await this.isReady())) return null;

    try {
      const result = await this.client.eval(
        READ_CACHE_HIT_SCRIPT,
        2,
        this.keyNamespace + key,
        this.keyNamespace + INVALIDATION_STREAM_KEY,
        INVALIDATION_HIT_HISTORY_LIMIT,
      );
      if (!Array.isArray(result) || typeof result[0] !== 'string' || !Array.isArray(result[1])) return null;
      if (!result[1].every((event: unknown) => typeof event === 'string')) return null;
      return { payload: result[0], events: result[1] };
    } catch {
      this.logUnavailable();
      return null;
    }
  }

  async delete(key: string): Promise<number> {
    await this.requireConnection();
    return this.client.del(this.keyNamespace + key);
  }

  async getInvalidationPosition(): Promise<CacheInvalidationPosition> {
    return this.runInvalidationStream();
  }

  async readInvalidationHistory(
    start: CacheInvalidationPosition,
  ): Promise<{ position: CacheInvalidationPosition; events: string[] } | null> {
    await this.requireConnection();
    const result = await this.client.eval(
      READ_CACHE_MISS_HISTORY_SCRIPT,
      1,
      this.keyNamespace + INVALIDATION_STREAM_KEY,
      start.epoch,
      start.id,
      INVALIDATION_HIT_HISTORY_LIMIT,
    );
    if (!Array.isArray(result) || typeof result[0] !== 'string' || !Array.isArray(result[1])) return null;
    if (!result[1].every((event: unknown) => typeof event === 'string')) return null;
    return { position: { epoch: start.epoch, id: result[0] }, events: result[1] };
  }

  async setCacheIfCurrent(
    key: string,
    payload: string,
    ttl: number,
    position: CacheInvalidationPosition,
  ): Promise<boolean> {
    await this.requireConnection();
    const result = await this.client.eval(
      SET_CACHE_IF_CURRENT_SCRIPT,
      2,
      this.keyNamespace + key,
      this.keyNamespace + INVALIDATION_STREAM_KEY,
      position.epoch,
      position.id,
      payload,
      ttl,
    );
    return result === 1;
  }

  /** Rejects on Redis errors or timeouts. A timeout does not confirm whether Redis appended the event. */
  async appendInvalidationEvent(event: CacheInvalidationEvent): Promise<CacheInvalidationPosition> {
    return this.runInvalidationStream(JSON.stringify(event));
  }

  async invalidateCacheKey(
    event: Extract<CacheInvalidationEvent, { mode: 'key' }>,
  ): Promise<CacheInvalidationPosition> {
    return this.runInvalidationStream(JSON.stringify(event), event.key);
  }

  private async runInvalidationStream(event?: string, keyToDelete?: string): Promise<CacheInvalidationPosition> {
    await this.requireConnection();
    const keys = [this.keyNamespace + INVALIDATION_STREAM_KEY];
    if (keyToDelete !== undefined) keys.push(this.keyNamespace + keyToDelete);

    const result = await this.client.eval(
      INVALIDATION_STREAM_SCRIPT,
      keys.length,
      ...keys,
      randomUUID(),
      INVALIDATION_STREAM_CAPACITY,
      ...(event === undefined ? [] : [event]),
    );
    if (
      !Array.isArray(result) ||
      (result.length !== 2 &&
        !(keyToDelete !== undefined && result.length === 3 && result[2] === 'cleanup_failed')) ||
      typeof result[0] !== 'string' ||
      !result[0] ||
      typeof result[1] !== 'string' ||
      !/^\d+-\d+$/.test(result[1])
    ) {
      throw new Error('Redis returned an invalid cache invalidation stream position.');
    }

    if (result[2] === 'cleanup_failed') {
      this.logger.warn('Physical cache cleanup failed after the invalidation event was recorded.');
    }

    return { epoch: result[0], id: result[1] };
  }

  async getKeyPrefix(prefix: string): Promise<string[]> {
    const keys = new Set<string>();
    for await (const batch of this.scanPrefix(prefix)) {
      for (const key of batch) keys.add(key.slice(this.keyNamespace.length));
    }
    return [...keys];
  }

  async deletePrefix(prefix: string, matches?: (key: string) => boolean): Promise<number> {
    let deleted = 0;
    for await (const batch of this.scanPrefix(prefix)) {
      const selected = matches ? batch.filter((key) => matches(key.slice(this.keyNamespace.length))) : batch;
      for (let index = 0; index < selected.length; index += scanBatchSize) {
        deleted += await this.client.del(...selected.slice(index, index + scanBatchSize));
      }
    }
    return deleted;
  }

  onModuleDestroy(): void {
    this.client.disconnect();
  }

  private async *scanPrefix(prefix: string): AsyncGenerator<string[]> {
    if (!prefix) throw new Error('Redis key prefix must not be empty.');
    await this.requireConnection();

    const pattern = (this.keyNamespace + prefix).replace(/[\\*?[\]]/g, '\\$&') + '*';
    let cursor = '0';
    do {
      const [nextCursor, keys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', scanBatchSize);
      yield keys;
      cursor = nextCursor;
    } while (cursor !== '0');
  }

  private async requireConnection(): Promise<void> {
    if (!(await this.isReady())) throw new Error('Redis is unavailable.');
  }

  private async isReady(): Promise<boolean> {
    if (this.client.status === 'wait') {
      this.connection = this.client.connect().catch(() => this.logUnavailable());
    }
    if (this.connection) {
      await this.connection;
      this.connection = undefined;
    }

    return this.client.status === 'ready';
  }

  private logUnavailable(): void {
    if (this.unavailableLogged) return;

    this.unavailableLogged = true;
    this.logger.warn('Redis is unavailable. Requests will continue without cache.');
  }
}
