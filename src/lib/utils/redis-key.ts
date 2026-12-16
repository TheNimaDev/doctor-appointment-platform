import type { ExecutionContext } from '@nestjs/common';
import type { AccessRequest, CacheableOptions, CacheEvictOptions, CacheInvalidationEvent } from '@/types';

const paginationDefaults = { page: '1', limit: '10', order: 'ASC' };

export class RedisKey {
  static build(resource: string, ...parts: string[]): string {
    return ['app', resource, ...parts].map((part) => encodeURIComponent(part)).join(':');
  }

  static resourcePrefix(resource: string): string {
    return this.build(resource) + ':';
  }

  static keyPrefix(context: ExecutionContext, options: CacheableOptions): string | null {
    const request = context.switchToHttp().getRequest<AccessRequest>();
    const userId = options.self ? request.user?.userId : undefined;
    if (options.self && !userId) return null;

    const params = (options.paramsKey ?? []).map((name) => [name, request.params[name]]);
    if (params.some(([, value]) => value === undefined)) return null;
    const query = (options.query ?? []).map((name) => [name, request.query[name]]);
    const pagination = options.pagination
      ? Object.entries(paginationDefaults).map(([name, value]) => [name, request.query[name] ?? value])
      : [];

    return this.build(
      options.resource,
      request.method,
      request.baseUrl + request.path,
      context.getClass().name,
      context.getHandler().name,
      JSON.stringify(userId ?? null),
      JSON.stringify(params),
      JSON.stringify(query),
      JSON.stringify(pagination),
      JSON.stringify(options.extraKeys ?? []),
      options.pagination ? 'list' : (options.kind ?? 'single'),
    );
  }

  static resolveResourceInvalidation(
    context: ExecutionContext,
    options: Extract<CacheEvictOptions, { mode: 'resource' }>,
  ): Extract<CacheInvalidationEvent, { mode: 'resource' }> {
    if (!options.resource) throw new Error('Cache eviction resource must not be empty.');

    const { paramsKey, ...event } = options;
    const request = context.switchToHttp().getRequest<AccessRequest>();
    const params = Object.entries(paramsKey ?? {}).map(([cacheName, routeName]) => {
      const value = request.params[routeName];
      if (typeof value !== 'string') throw new Error('Cache eviction route parameter is missing or invalid.');
      return [cacheName, value] as const;
    });
    return { ...event, params: Object.fromEntries(params) };
  }

  static resourceInvalidationMatcher(
    event: Extract<CacheInvalidationEvent, { mode: 'resource' }>,
  ): (key: string) => boolean {
    const prefix = this.resourcePrefix(event.resource);
    const params = Object.entries(event.params ?? {}).map(([name, value]) => [name, JSON.stringify(value)] as const);
    const matchesFilters =
      event.kind || event.pagination || event.extraKeys || params.length > 0
        ? this.matchResourceFilters(event, params)
        : undefined;
    return (key) => key.startsWith(prefix) && (matchesFilters?.(key) ?? true);
  }

  static matchesInvalidationEvent(key: string, serialized: string): boolean {
    const event = JSON.parse(serialized) as Partial<CacheInvalidationEvent> | null;
    if (event?.mode === 'key' && typeof event.key === 'string') return key === event.key;
    if (event?.mode === 'prefix' && typeof event.prefix === 'string' && event.prefix) {
      return key.startsWith(event.prefix);
    }
    if (event?.mode === 'resource' && typeof event.resource === 'string' && event.resource) {
      const { kind, pagination, extraKeys, params } = event;
      if (
        (kind !== undefined && kind !== 'list' && kind !== 'single') ||
        (pagination !== undefined && pagination !== true) ||
        (extraKeys !== undefined &&
          (!Array.isArray(extraKeys) || !extraKeys.every((value) => typeof value === 'string'))) ||
        (params !== undefined &&
          (!params ||
            typeof params !== 'object' ||
            Array.isArray(params) ||
            !Object.values(params).every((value) => typeof value === 'string')))
      ) {
        throw new Error('Invalid cache resource invalidation event.');
      }

      return this.resourceInvalidationMatcher(event as Extract<CacheInvalidationEvent, { mode: 'resource' }>)(key);
    }
    throw new Error('Invalid cache invalidation event.');
  }

  private static matchResourceFilters(
    options: { kind?: 'list' | 'single'; pagination?: true; extraKeys?: readonly string[] },
    params: readonly (readonly [string, string])[],
  ): (key: string) => boolean {
    const extras = options.extraKeys && encodeURIComponent(JSON.stringify(options.extraKeys));

    return (key) => {
      const parts = key.split(':');
      if (parts.length !== 11 && parts.length !== 12) return false;

      const [, , , , , , , encodedParams, , encodedPagination, encodedExtras, encodedKind] = parts;
      const pagination = encodedPagination !== encodeURIComponent('[]');
      const kind = encodedKind ?? (pagination ? 'list' : 'single');
      if ((options.kind && options.kind !== kind) || (options.pagination && !pagination)) return false;
      if (extras !== undefined && encodedExtras !== extras) return false;
      if (params.length === 0) return true;

      try {
        const cachedParams = new Map<string, unknown>(JSON.parse(decodeURIComponent(encodedParams)));
        return params.every(([name, value]) => JSON.stringify(cachedParams.get(name)) === value);
      } catch {
        return false;
      }
    };
  }
}
