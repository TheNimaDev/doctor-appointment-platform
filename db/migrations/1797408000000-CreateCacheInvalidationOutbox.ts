import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCacheInvalidationOutbox1797408000000 implements MigrationInterface {
  name = 'CreateCacheInvalidationOutbox1797408000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE cache_invalidation_outbox (
        id varchar(36) NOT NULL,
        event json NOT NULL,
        availableAt datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        attempts int unsigned NOT NULL DEFAULT 0,
        PRIMARY KEY (id),
        INDEX IDX_cache_outbox_available (availableAt, id)
      ) ENGINE=InnoDB
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE cache_invalidation_outbox');
  }
}
