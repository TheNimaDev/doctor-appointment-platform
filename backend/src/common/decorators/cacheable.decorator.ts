import { SetMetadata } from '@nestjs/common';
import type { CacheableOptions } from '@/types';

export const CACHEABLE_METADATA = Symbol('CACHEABLE_KEY');

export const Cacheable = (options: CacheableOptions) => SetMetadata(CACHEABLE_METADATA, options);
