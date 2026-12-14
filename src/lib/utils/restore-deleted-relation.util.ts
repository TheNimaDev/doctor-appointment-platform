import { FindOptionsWhere, IsNull, Not, Repository } from 'typeorm';

export async function restoreDeletedRelation<T extends { id: string; deletedAt: Date | null }>(
  repository: Repository<T>,
  relation: T,
): Promise<T | null> {
  return repository.manager.transaction(async (manager) => {
    const transactionRepository = manager.withRepository(repository);
    const criteria = { id: relation.id, deletedAt: Not(IsNull()) } as FindOptionsWhere<T>;
    const result = await transactionRepository.restore(criteria);

    if (!result.affected) {
      return null;
    }

    return transactionRepository.findOneByOrFail({ id: relation.id } as FindOptionsWhere<T>);
  });
}
