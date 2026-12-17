import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { CacheInvalidationEvent } from '@/types';

@Entity('cache_invalidation_outbox')
@Index('IDX_cache_outbox_available', ['availableAt', 'id'])
export class CacheInvalidationOutbox {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'json' })
  event: CacheInvalidationEvent;

  @Column({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  availableAt: Date;

  @Column({ type: 'int', unsigned: true, default: 0 })
  attempts: number;
}
