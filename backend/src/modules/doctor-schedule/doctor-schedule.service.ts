import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { DoctorSchedule } from './entities';
import { checkDatabaseError, timeToMinutes } from '@/lib';
import {
  BaseException,
  CreateDoctorSchedulePayload,
  DeleteDoctorSchedulePayload,
  DoctorScheduleResponse,
  DoctorScheduleWriteOptions,
  DoctorSchedulesResponse,
  FindActiveClinicSchedulesPayload,
  FindActiveDoctorClinicSchedulesPayload,
  FindActiveDoctorScheduleByIdPayload,
  FindActiveDoctorSchedulesPayload,
  FindAllDoctorSchedulesPayload,
  FindClinicSchedulesPayload,
  FindDoctorClinicSchedulesPayload,
  FindDoctorScheduleByIdPayload,
  FindDoctorSchedulesPayload,
  UpdateDoctorSchedulePayload,
  UpdateDoctorScheduleStatusPayload,
} from '@/types';
import { DoctorClinicService } from '@/modules/doctor-clinic/doctor-clinic.service';
import { DoctorService } from '@/modules/doctor/doctor.service';
import { ClinicService } from '@/modules/clinic/clinic.service';
import { ScheduleStatus } from './enums';
import { SLOT_DURATION_MINUTES } from './constants/doctor-schedule.constants';
import { lockSchedule, lockScheduleParents } from './utils/schedule-locks';
import { reconcileScheduleSlots } from '@/modules/time-slot/utils/schedule-slots';

@Injectable()
export class DoctorScheduleService {
  constructor(
    @InjectRepository(DoctorSchedule)
    private readonly doctorScheduleRepository: Repository<DoctorSchedule>,

    private readonly doctorClinicService: DoctorClinicService,
    private readonly doctorService: DoctorService,
    private readonly clinicService: ClinicService,
  ) {}

  /**
   * Get the appropriate DoctorSchedule repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<DoctorSchedule> {
    return manager?.getRepository(DoctorSchedule) ?? this.doctorScheduleRepository;
  }

  private validateScheduleTime({
    startTime,
    endTime,
    slotDuration,
  }: Pick<DoctorSchedule, 'startTime' | 'endTime' | 'slotDuration'>): void {
    const { min, max } = SLOT_DURATION_MINUTES;
    if (!Number.isInteger(slotDuration) || slotDuration < min || slotDuration > max) {
      throw new BadRequestException({
        message: `Slot duration must be an integer between ${min} and ${max} minutes.`,
        error: 'Invalid Slot Duration',
      } satisfies BaseException);
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:00)?$/;
    if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
      throw new BadRequestException({
        message: 'Schedule times must use whole minutes within a single day.',
        error: 'Invalid Schedule Time',
      } as BaseException);
    }

    const availableMinutes = timeToMinutes(endTime) - timeToMinutes(startTime);
    if (availableMinutes < slotDuration) {
      throw new BadRequestException({
        message: 'The schedule must end after it starts and allow at least one full slot.',
        error: 'Invalid Schedule Time Range',
      } satisfies BaseException);
    }
  }

  /**
   * Create a new doctor schedule.
   * Invalid schedule times return 400 before the caller's manager is checked.
   * With valid input, an active caller transaction returns 409. Otherwise, starts a READ COMMITTED transaction.
   */
  async createDoctorSchedule(payload: CreateDoctorSchedulePayload): Promise<DoctorScheduleResponse> {
    this.validateScheduleTime(payload);

    try {
      return await this.inScheduleTransaction(payload.manager, async (manager) => {
        const { doctorClinic } = await this.doctorClinicService.findByDoctorAndClinic({
          clinicId: payload.clinicId,
          doctorId: payload.doctorId,
          manager,
        });
        const { parentsActive, link } = await lockScheduleParents(manager, doctorClinic);
        if (link.deletedAt) {
          throw new NotFoundException({
            message: 'Doctor clinic relationship not found.',
            error: 'Doctor Clinic Not Found',
          } satisfies BaseException);
        }
        const repository = this.getRepository(manager);
        const schedule = repository.create({
          doctorClinicId: link.id,
          dayOfWeek: payload.dayOfWeek,
          startTime: payload.startTime,
          endTime: payload.endTime,
          slotDuration: payload.slotDuration,
        });
        const doctorSchedule = await repository.save(schedule);
        await reconcileScheduleSlots(manager, doctorSchedule, parentsActive);
        return { doctorSchedule };
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'DoctorSchedule',
        conflictField: ['doctorClinicId', 'dayOfWeek', 'startTime', 'endTime'],
      });
    }
  }

  private inScheduleTransaction<T>(manager: EntityManager | undefined, run: (manager: EntityManager) => Promise<T>) {
    if (manager?.queryRunner?.isTransactionActive) {
      throw new ConflictException({
        message: 'Schedule changes must start their own transaction.',
        error: 'Schedule Transaction Already Active',
      } satisfies BaseException);
    }
    return (manager ?? this.doctorScheduleRepository.manager).transaction('READ COMMITTED', run);
  }

  private async changeSchedule(
    payload: DoctorScheduleWriteOptions & { id: string },
    change: (schedule: DoctorSchedule, manager: EntityManager) => Promise<DoctorSchedule>,
  ): Promise<DoctorScheduleResponse> {
    try {
      return await this.inScheduleTransaction(payload.manager, async (manager) => {
        const { schedule, parentsActive } = await lockSchedule(manager, payload.id);
        if (schedule.deletedAt) {
          throw new NotFoundException({
            message: 'Doctor schedule not found in database.',
            error: 'Doctor Schedule Not Found',
          } satisfies BaseException);
        }
        const doctorSchedule = await change(schedule, manager);
        await reconcileScheduleSlots(manager, doctorSchedule, parentsActive);
        return { doctorSchedule };
      });
    } catch (e) {
      checkDatabaseError({ e: e as Error, mainResource: 'DoctorSchedule' });
    }
  }

  /**
   * Get a doctor active schedule by ID.
   */
  async getActiveById(payload: FindActiveDoctorScheduleByIdPayload): Promise<DoctorScheduleResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedule = await repository.findOne({
      where: {
        id: payload.id,
        status: ScheduleStatus.ACTIVE,
      },
    });

    if (!doctorSchedule) {
      throw new NotFoundException({
        message: 'Doctor schedule not found in database.',
        error: 'Doctor Schedule Not Found',
      } as BaseException);
    }

    return {
      doctorSchedule,
    };
  }

  /**
   * Get a doctor schedule by ID.
   */
  async getById(payload: FindDoctorScheduleByIdPayload): Promise<DoctorScheduleResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedule = await repository.findOne({
      where: {
        id: payload.id,
      },
    });

    if (!doctorSchedule) {
      throw new NotFoundException({
        message: 'Doctor schedule not found in database.',
        error: 'Doctor Schedule Not Found',
      } as BaseException);
    }

    return {
      doctorSchedule,
    };
  }

  /**
   * Get all active schedules belonging to a clinic.
   */
  async findActiveByClinic(payload: FindActiveClinicSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    const { clinic } = await this.clinicService.findById({
      id: payload.clinicId,
      manager: payload.manager,
    });

    const { doctorClinics } = await this.doctorClinicService.findByClinicId({
      clinicId: clinic.id,
      manager: payload.manager,
    });

    const doctorSchedules = await repository.find({
      where: {
        doctorClinicId: In(doctorClinics.map((doctorClinic) => doctorClinic.id)),
        status: ScheduleStatus.ACTIVE,
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }

  /**
   * Get all schedules belonging to a clinic.
   */
  async findByClinic(payload: FindClinicSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedules = await repository.find({
      where: {
        doctorClinic: {
          clinicId: payload.clinicId,
        },
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });
    return {
      doctorSchedules,
    };
  }

  /**
   * Get all active schedules belonging to a doctor.
   */
  async findActiveByDoctor(payload: FindActiveDoctorSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    await this.doctorService.findById({
      id: payload.doctorId,
      manager: payload.manager,
    });

    const doctorSchedules = await repository.find({
      where: {
        doctorClinic: {
          doctorId: payload.doctorId,
        },
        status: ScheduleStatus.ACTIVE,
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }

  /**
   * Get all schedules belonging to a doctor.
   */
  async findByDoctor(payload: FindDoctorSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedules = await repository.find({
      where: {
        doctorClinic: {
          doctorId: payload.doctorId,
        },
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }

  /**
   * Get all active schedules belonging to a doctor-clinic relation.
   */
  async findActiveByDoctorAndClinic(payload: FindActiveDoctorClinicSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    await this.doctorService.findById({
      id: payload.doctorId,
      manager: payload.manager,
    });

    await this.clinicService.findById({
      id: payload.clinicId,
      manager: payload.manager,
    });

    const { doctorClinic } = await this.doctorClinicService.findByDoctorAndClinic({
      clinicId: payload.clinicId,
      doctorId: payload.doctorId,
      manager: payload.manager,
    });

    const doctorSchedules = await repository.find({
      where: {
        doctorClinicId: doctorClinic.id,
        status: ScheduleStatus.ACTIVE,
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }

  /**
   * Get all schedules belonging to a doctor-clinic relation.
   */
  async findByDoctorAndClinic(payload: FindDoctorClinicSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedules = await repository.find({
      where: {
        doctorClinic: {
          doctorId: payload.doctorId,
          clinicId: payload.clinicId,
        },
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }

  /**
   * Update a doctor schedule.
   * An active caller transaction returns 409 before the merged values are validated.
   * Invalid merged values return 400 inside the new READ COMMITTED transaction.
   */
  async updateDoctorSchedule(payload: UpdateDoctorSchedulePayload): Promise<DoctorScheduleResponse> {
    return this.changeSchedule(payload, (schedule, manager) => {
      if (payload.dayOfWeek !== undefined) schedule.dayOfWeek = payload.dayOfWeek;
      if (payload.startTime !== undefined) schedule.startTime = payload.startTime;
      if (payload.endTime !== undefined) schedule.endTime = payload.endTime;
      if (payload.slotDuration !== undefined) schedule.slotDuration = payload.slotDuration;
      this.validateScheduleTime(schedule);
      return this.getRepository(manager).save(schedule);
    });
  }

  /**
   * Update a doctor schedule's status.
   * An active caller transaction returns 409 before any activation validation.
   * Activation validates the saved schedule in the new READ COMMITTED transaction and returns 400 for invalid times.
   */
  async updateDoctorScheduleStatus(payload: UpdateDoctorScheduleStatusPayload): Promise<DoctorScheduleResponse> {
    return this.changeSchedule(payload, (schedule, manager) => {
      if (payload.status === ScheduleStatus.ACTIVE) this.validateScheduleTime(schedule);
      schedule.status = payload.status;
      return this.getRepository(manager).save(schedule);
    });
  }

  /**
   * Soft-delete a doctor schedule.
   * An active caller transaction returns 409. Otherwise, starts a READ COMMITTED transaction.
   * The schedule times are not validated for deletion.
   */
  async deleteDoctorSchedule(payload: DeleteDoctorSchedulePayload): Promise<void> {
    await this.changeSchedule(payload, async (schedule, manager) => {
      await this.getRepository(manager).softDelete(schedule.id);
      schedule.deletedAt = new Date();
      return schedule;
    });
  }

  /**
   * Get all doctor schedules.
   */
  async findAll(payload: FindAllDoctorSchedulesPayload): Promise<DoctorSchedulesResponse> {
    const repository = this.getRepository(payload.manager);

    const doctorSchedules = await repository.find({
      where: {
        ...(payload.status !== undefined && {
          status: payload.status,
        }),
      },
      order: {
        dayOfWeek: 'ASC',
        startTime: 'ASC',
      },
    });

    return {
      doctorSchedules,
    };
  }
}
