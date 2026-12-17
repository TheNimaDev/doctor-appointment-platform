export type CacheKind = 'list' | 'single';

export interface CacheInvalidationPosition {
  epoch: string;
  id: string;
}

export type CacheInvalidationEvent =
  | { mode: 'key'; key: string }
  | { mode: 'prefix'; prefix: string }
  | ({
      mode: 'resource';
      resource: string;
      extraKeys?: readonly string[];
      /** Cached parameter names mapped to their resolved values. */
      params?: Readonly<Record<string, string>>;
    } & ({ pagination: true; kind?: 'list' } | { pagination?: never; kind?: CacheKind }));

export type CacheableOptions = {
  resource: string;
  ttl: number;
  self?: boolean;
  paramsKey?: readonly string[];
  extraKeys?: readonly string[];
  query?: readonly string[];
} & ({ pagination?: boolean; kind?: 'list' } | { pagination?: false; kind: 'single' });

export type CacheEvictOptions =
  | { mode: 'key'; key: string }
  | { mode: 'prefix'; prefix: string }
  | ({
      mode: 'resource';
      resource: string;
      kind?: CacheKind;
      extraKeys?: readonly string[];
      paramsKey?: Readonly<Record<string, string>>;
    } & ({ pagination: true; kind?: 'list' } | { pagination?: never }));
