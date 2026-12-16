import { SetMetadata } from '@nestjs/common';
import type { CacheEvictOptions } from '@/types';

export const CACHE_EVICT_METADATA = Symbol('CACHE_EVICT_KEY');

export const CacheEvict = (...options: [CacheEvictOptions, ...CacheEvictOptions[]]) =>
  SetMetadata(CACHE_EVICT_METADATA, options);
