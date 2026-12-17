import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { Specialty } from './entities';

import {
  BaseException,
  CreateSpecialtyPayload,
  DeleteSpecialtyPayload,
  FindSpecialtiesPayload,
  FindSpecialtyByIdPayload,
  FindSpecialtyBySlugPayload,
  SpecialtiesResponse,
  SpecialtyResponse,
  UpdateSpecialtyPayload,
} from '@/types';

import { checkDatabaseError } from '@/lib';
import { CacheInvalidationOutbox } from '@/modules/redis/entities/cache-invalidation-outbox.entity';

export const SPECIALTIES_CACHE_RESOURCE = 'specialties';

@Injectable()
export class SpecialtyService {
  constructor(
    @InjectRepository(Specialty)
    private readonly specialtyRepository: Repository<Specialty>,
  ) {}

  /**
   * Get the appropriate Specialty repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<Specialty> {
    return manager?.getRepository(Specialty) ?? this.specialtyRepository;
  }

  private async changeSpecialty<T>(
    manager: EntityManager | undefined,
    change: (repository: Repository<Specialty>) => Promise<T>,
  ): Promise<T> {
    const run = async (transactionManager: EntityManager) => {
      const result = await change(this.getRepository(transactionManager));
      await transactionManager.insert(CacheInvalidationOutbox, {
        event: { mode: 'resource', resource: SPECIALTIES_CACHE_RESOURCE },
      });
      return result;
    };

    return (manager ?? this.specialtyRepository.manager).transaction(run);
  }

  /**
   * Create a new specialty.
   */
  async createSpecialty(payload: CreateSpecialtyPayload): Promise<SpecialtyResponse> {
    try {
      return await this.changeSpecialty(payload.manager, async (repository) => {
        const specialty = repository.create({
          name: payload.name,
          slug: payload.slug,
          description: payload.description,
        });
        return { specialty: await repository.save(specialty) };
      });
    } catch (error) {
      checkDatabaseError({
        e: error as Error,
        mainResource: 'Specialty',
        conflictField: ['name', 'slug'],
      });
    }
  }

  /**
   * Get all specialties.
   */
  async findAll(payload: FindSpecialtiesPayload): Promise<SpecialtiesResponse> {
    const repository = this.getRepository(payload.manager);

    const specialties = await repository.find({
      order: {
        name: 'ASC',
      },
    });

    return {
      specialties,
    };
  }

  /**
   * Get a specialty by ID.
   */
  async getById(payload: FindSpecialtyByIdPayload): Promise<SpecialtyResponse> {
    const repository = this.getRepository(payload.manager);

    const specialty = await repository.findOne({
      where: {
        id: payload.id,
      },
    });

    if (!specialty) {
      throw new NotFoundException({
        message: 'Specialty not found in database.',
        error: 'Specialty Not Found',
      } as BaseException);
    }

    return {
      specialty,
    };
  }

  /**
   * Find a specialty by slug.
   */
  async findBySlug(payload: FindSpecialtyBySlugPayload): Promise<SpecialtyResponse> {
    const repository = this.getRepository(payload.manager);

    const specialty = await repository.findOne({
      where: {
        slug: payload.slug,
      },
    });

    if (!specialty) {
      throw new NotFoundException({
        message: 'Specialty not found in database.',
        error: 'Specialty Not Found',
      } as BaseException);
    }

    return {
      specialty,
    };
  }

  /**
   * Update a specialty.
   */
  async updateSpecialty(payload: UpdateSpecialtyPayload): Promise<SpecialtyResponse> {
    try {
      return await this.changeSpecialty(payload.manager, async (repository) => {
        const specialty = await repository.findOne({
          where: { id: payload.id },
          lock: { mode: 'pessimistic_write' },
        });
        if (!specialty) {
          throw new NotFoundException({
            message: 'Specialty not found in database.',
            error: 'Specialty Not Found',
          } as BaseException);
        }

        repository.merge(specialty, { name: payload.name, slug: payload.slug, description: payload.description });
        return { specialty: await repository.save(specialty) };
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Specialty',
        conflictField: ['name', 'slug'],
      });
    }
  }

  /**
   * Soft-delete a specialty.
   */
  async deleteSpecialty(payload: DeleteSpecialtyPayload): Promise<void> {
    try {
      await this.changeSpecialty(payload.manager, async (repository) => {
        const result = await repository.softDelete({ id: payload.id });

        if (result.affected === 0) {
          throw new NotFoundException({
            message: 'Specialty not found in database.',
            error: 'Specialty Not Found',
          } as BaseException);
        }
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Specialty',
      });
    }
  }
}
