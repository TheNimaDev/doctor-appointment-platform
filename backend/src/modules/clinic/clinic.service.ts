import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Clinic } from './entities';
import {
  ClinicResponse,
  ClinicsResponse,
  CreateClinicPayload,
  DeleteClinicPayload,
  FindClinicByIdPayload,
  FindClinicByOwnerIdPayload,
  FindClinicsPayload,
  UpdateClinicPayload,
  UpdateClinicStatusPayload,
} from '@/types';
import { BaseException } from '@/types';
import { checkDatabaseError } from '@/lib';
import { ClinicStatus } from './enums';

import { CacheInvalidationOutbox } from '@/modules/redis/entities/cache-invalidation-outbox.entity';

export const CLINICS_CACHE_RESOURCE = 'clinics';

@Injectable()
export class ClinicService {
  constructor(
    @InjectRepository(Clinic)
    private readonly clinicRepository: Repository<Clinic>,
  ) {}

  /**
   * Get the appropriate Clinic repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<Clinic> {
    return manager?.getRepository(Clinic) ?? this.clinicRepository;
  }

  private async changeClinic<T>(
    manager: EntityManager | undefined,
    change: (repository: Repository<Clinic>) => Promise<T>,
  ): Promise<T> {
    return (manager ?? this.clinicRepository.manager).transaction(async (transactionManager) => {
      const result = await change(this.getRepository(transactionManager));
      await transactionManager.insert(CacheInvalidationOutbox, {
        event: { mode: 'resource', resource: CLINICS_CACHE_RESOURCE },
      });
      return result;
    });
  }

  /**
   * Create a new clinic.
   */
  async create(payload: CreateClinicPayload): Promise<ClinicResponse> {
    try {
      return await this.changeClinic(payload.manager, async (repository) => {
        const clinic = repository.create({
          ownerId: payload.ownerId,
          name: payload.name,
          address: payload.address,
          city: payload.city,
          phone: payload.phone,
          latitude: payload.latitude?.toString() ?? null,
          longitude: payload.longitude?.toString() ?? null,
          description: payload.description,
        });

        const savedClinic = await repository.save(clinic);

        return {
          clinic: savedClinic,
        };
      });
    } catch (error) {
      checkDatabaseError({
        e: error as Error,
        mainResource: 'Clinic',
        conflictField: 'name',
        notFoundField: 'ownerId',
        notFoundResource: 'User',
      });
    }
  }

  /**
   * Find all clinics.
   */
  async findAll(payload: FindClinicsPayload): Promise<ClinicsResponse> {
    const repository = this.getRepository(payload.manager);

    const status = payload?.status ? payload.status : ClinicStatus.ACTIVE;

    const clinics = await repository.find({
      where: {
        status,
      },
      order: {
        createdAt: 'ASC',
      },
    });

    return {
      clinics,
    };
  }

  /**
   * Find an active clinic by ID.
   */
  async findActiveById(payload: FindClinicByIdPayload): Promise<ClinicResponse> {
    const repository = this.getRepository(payload.manager);

    const clinic = await repository.findOne({
      where: {
        id: payload.id,
        status: ClinicStatus.ACTIVE,
      },
    });

    if (!clinic) {
      throw new NotFoundException({
        message: 'Clinic not found in database.',
        error: 'Clinic Not Found',
      } as BaseException);
    }

    return {
      clinic,
    };
  }

  /**
   * Find a clinic by ID.
   */
  async findById(payload: FindClinicByIdPayload): Promise<ClinicResponse> {
    const repository = this.getRepository(payload.manager);

    const clinic = await repository.findOne({
      where: {
        id: payload.id,
      },
    });

    if (!clinic) {
      throw new NotFoundException({
        message: 'Clinic not found in database.',
        error: 'Clinic Not Found',
      } as BaseException);
    }

    return {
      clinic,
    };
  }

  /**
   * Find clinic belonging to an owner.
   */
  async findByOwnerId(payload: FindClinicByOwnerIdPayload): Promise<ClinicResponse> {
    const repository = this.getRepository(payload.manager);

    const clinic = await repository.findOne({
      where: {
        ownerId: payload.ownerId,
      },
    });

    if (!clinic) {
      throw new NotFoundException({
        message: 'Clinic not found in database.',
        error: 'Clinic Not Found',
      } as BaseException);
    }

    return {
      clinic,
    };
  }

  /**
   * Update an existing clinic.
   */
  async update(payload: UpdateClinicPayload): Promise<ClinicResponse> {
    try {
      return await this.changeClinic(payload.manager, async (repository) => {
        const updatedClinic = await repository.findOne({
          where: { id: payload.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!updatedClinic) {
          throw new NotFoundException({
            message: 'Clinic not found in database.',
            error: 'Clinic Not Found',
          } as BaseException);
        }

        repository.merge(updatedClinic, {
          ...(payload.name !== undefined && {
            name: payload.name,
          }),
          ...(payload.address !== undefined && {
            address: payload.address,
          }),
          ...(payload.city !== undefined && {
            city: payload.city,
          }),
          ...(payload.phone !== undefined && {
            phone: payload.phone,
          }),
          ...(payload.latitude !== undefined && {
            latitude: payload.latitude?.toString() ?? null,
          }),
          ...(payload.longitude !== undefined && {
            longitude: payload.longitude?.toString() ?? null,
          }),
          ...(payload.description !== undefined && {
            description: payload.description,
          }),
        });

        const savedClinic = await repository.save(updatedClinic);

        return {
          clinic: savedClinic,
        };
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Clinic',
        conflictField: 'name',
      });
    }
  }

  /**
   * Update a clinic status.
   */
  async updateStatus(payload: UpdateClinicStatusPayload): Promise<ClinicResponse> {
    try {
      return await this.changeClinic(payload.manager, async (repository) => {
        const clinic = await repository.findOne({
          where: { id: payload.id },
          lock: { mode: 'pessimistic_write' },
        });
        if (!clinic) {
          throw new NotFoundException({
            message: 'Clinic not found in database.',
            error: 'Clinic Not Found',
          } as BaseException);
        }

        clinic.status = payload.status;

        const updatedClinic = await repository.save(clinic);

        return {
          clinic: updatedClinic,
        };
      });
    } catch (error) {
      checkDatabaseError({
        e: error as Error,
        mainResource: 'Clinic',
      });
    }
  }

  /**
   * Soft-delete a clinic.
   */
  async delete(payload: DeleteClinicPayload): Promise<void> {
    try {
      await this.changeClinic(payload.manager, async (repository) => {
        const result = await repository.softDelete({
          id: payload.id,
        });

        if (result.affected === 0) {
          throw new NotFoundException({
            message: 'Clinic not found in database.',
            error: 'Clinic Not Found',
          } as BaseException);
        }
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Clinic',
      });
    }
  }
}
