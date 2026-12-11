import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TimeSlot } from './entities';
import { TimeSlotStatus } from './enums';
import { TIME_SLOT_ALLOWED_TRANSITIONS } from './constants';
import {
  BaseException,
  TimeSlotResponse,
  TimeSlotsResponse,
  EnsureTimeSlotsPayload,
  FindTimeSlotsByClinicOrDoctorPayload,
  FindTimeSlotsByClinicAndDoctorPayload,
  GetTimeSlotByIdPayload,
  TimeSlotAppointmentHoldPayload,
  UpdateTimeSlotStatusHandlerPayload,
  UpdateTimeSlotStatusPayload,
  DeleteTimeSlotPayload,
} from '@/types';
import {
  checkDatabaseError,
  combineDateAndTime,
  getServerDate,
  getServerDateTime,
  getServerTime,
  isDateTimeExpired,
} from '@/lib';
import { DatabaseService } from '@/modules/database/database.service';
import { DoctorService } from '@/modules/doctor/doctor.service';
import { DoctorClinicService } from '@/modules/doctor-clinic/doctor-clinic.service';
import { ClinicService } from '@/modules/clinic/clinic.service';
import { DoctorScheduleService } from '@/modules/doctor-schedule/doctor-schedule.service';
import { DoctorStatus } from '@/modules/doctor/enums';
import { ClinicStatus } from '@/modules/clinic/enums';
import { lockSchedule } from '@/modules/doctor-schedule/utils/schedule-locks';
import { matchesScheduleSlot } from '@/modules/doctor-schedule/utils/schedule-intervals';
import { reconcileScheduleSlots } from './utils/schedule-slots';

const availabilityRelations = { schedule: { doctorClinic: { doctor: true, clinic: true } } };

@Injectable()
export class TimeSlotService {
  constructor(
    @InjectRepository(TimeSlot)
    private readonly timeSlotRepository: Repository<TimeSlot>,

    private readonly databaseService: DatabaseService,
    private readonly doctorService: DoctorService,
    private readonly doctorClinicService: DoctorClinicService,
    private readonly clinicService: ClinicService,
    private readonly doctorScheduleService: DoctorScheduleService,
  ) {}

  /**
   * Get the appropriate TimeSlot repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<TimeSlot> {
    return manager?.getRepository(TimeSlot) ?? this.timeSlotRepository;
  }

  /**
   * Ensure time slots exist for the doctor, with a separate transaction for each schedule.
   */
  async ensureSlots(payload: EnsureTimeSlotsPayload): Promise<void> {
    const { doctorSchedules } = await this.doctorScheduleService.findActiveByDoctor({ doctorId: payload.doctorId });
    for (const { id } of doctorSchedules) {
      await this.databaseService.dataSource.transaction('READ COMMITTED', async (manager) => {
        const { parentsActive, schedule } = await lockSchedule(manager, id);
        await reconcileScheduleSlots(manager, schedule, parentsActive, payload);
      });
    }
  }

  private isPubliclyAvailable(slot: TimeSlot): boolean {
    const schedule = slot.schedule;
    const link = schedule?.doctorClinic;
    return (
      link?.doctor?.status === DoctorStatus.ACTIVE &&
      link.clinic?.status === ClinicStatus.ACTIVE &&
      !isDateTimeExpired(slot.date, slot.startTime) &&
      matchesScheduleSlot(schedule, slot)
    );
  }

  private filterPublicSlots(slots: TimeSlot[], publicAvailability?: boolean): TimeSlotsResponse {
    if (!publicAvailability) return { timeSlots: slots };
    return {
      timeSlots: slots.filter((slot) => this.isPubliclyAvailable(slot)).map(({ schedule: _schedule, ...slot }) => slot),
    };
  }

  /**
   * Get a time slot by ID.
   */
  async getById(payload: GetTimeSlotByIdPayload): Promise<TimeSlotResponse> {
    const repository = this.getRepository(payload.manager);
    const status = payload.publicAvailability ? TimeSlotStatus.AVAILABLE : payload.status;

    const timeSlot = await repository.findOne({
      relations: payload.publicAvailability ? availabilityRelations : undefined,
      where: {
        id: payload.id,
        ...(status && { status }),
      },
    });

    if (!timeSlot || (payload.publicAvailability && !this.isPubliclyAvailable(timeSlot))) {
      throw new NotFoundException({
        message: 'Time slot not found in database.',
        error: 'Time Slot Not Found',
      } as BaseException);
    }

    const { schedule: _schedule, ...response } = timeSlot;
    return { timeSlot: response };
  }

  /**
   * Find all time slots belonging to the clinic and doctor.
   */
  async findByClinicAndDoctor(payload: FindTimeSlotsByClinicAndDoctorPayload): Promise<TimeSlotsResponse> {
    const repository = this.getRepository(payload.manager);
    const status = payload.publicAvailability ? TimeSlotStatus.AVAILABLE : payload.status;

    const { doctorClinic } = await this.doctorClinicService.findByDoctorAndClinic({
      clinicId: payload.clinicId,
      doctorId: payload.doctorId,
      manager: payload.manager,
    });

    const timeSlots = await repository.find({
      relations: payload.publicAvailability ? availabilityRelations : undefined,
      where: {
        schedule: {
          doctorClinicId: doctorClinic.id,
        },
        ...(payload.date && {
          date: payload.date,
        }),
        ...(status && { status }),
      },
      order: {
        date: 'ASC',
        startTime: 'ASC',
      },
    });

    return this.filterPublicSlots(timeSlots, payload.publicAvailability);
  }

  /**
   * Find all time slots belonging to the clinic or doctor.
   */
  async findByClinicOrDoctor(payload: FindTimeSlotsByClinicOrDoctorPayload): Promise<TimeSlotsResponse> {
    const repository = this.getRepository(payload.manager);
    const status = payload.publicAvailability ? TimeSlotStatus.AVAILABLE : payload.status;

    if (payload.doctorId) {
      await this.doctorService.findById({
        id: payload.doctorId,
        manager: payload.manager,
      });
    } else if (payload.clinicId) {
      await this.clinicService.findById({
        id: payload.clinicId,
        manager: payload.manager,
      });
    }

    const timeSlots = await repository.find({
      relations: payload.publicAvailability ? availabilityRelations : undefined,
      where: {
        schedule: {
          doctorClinic: {
            ...(payload.doctorId && {
              doctorId: payload.doctorId,
            }),
            ...(payload.clinicId && {
              clinicId: payload.clinicId,
            }),
          },
        },
        ...(payload.date && {
          date: payload.date,
        }),
        ...(status && { status }),
      },
      order: {
        date: 'ASC',
        startTime: 'ASC',
      },
    });

    return this.filterPublicSlots(timeSlots, payload.publicAvailability);
  }

  /**
   * Update a time slot's status within a transaction.
   */
  async updateStatusHandler(payload: UpdateTimeSlotStatusHandlerPayload): Promise<TimeSlotResponse> {
    return await this.databaseService.dataSource.transaction(async (manager) => {
      return await this.updateStatus({ ...payload, manager });
    });
  }

  /**
   * Update a time slot's status.
   */
  async updateStatus(payload: UpdateTimeSlotStatusPayload): Promise<TimeSlotResponse> {
    const repository = this.getRepository(payload.manager);

    try {
      const query = repository.createQueryBuilder('timeSlot').where('timeSlot.id = :id', {
        id: payload.id,
      });

      if (payload.appointmentId) {
        query.addSelect('timeSlot.holdAppointmentId');
      }

      const timeSlot = await query.setLock('pessimistic_write').getOne();

      if (!timeSlot) {
        throw new NotFoundException({
          message: 'Time slot not found in database.',
          error: 'Time Slot Not Found',
        } as BaseException);
      }

      const allowed = TIME_SLOT_ALLOWED_TRANSITIONS[timeSlot.status];
      const ownedByAppointment = Boolean(payload.appointmentId && timeSlot.holdAppointmentId === payload.appointmentId);
      const releasingAppointmentSlot = Boolean(payload.appointmentId && payload.status === TimeSlotStatus.AVAILABLE);
      if ((payload.status === TimeSlotStatus.BOOKED || releasingAppointmentSlot) && !ownedByAppointment) {
        throw new BadRequestException({
          message: 'The time slot is no longer held by this appointment.',
          error: 'Time Slot Hold Mismatch',
        } as BaseException);
      }

      const expiryTime = payload.status === TimeSlotStatus.HELD ? timeSlot.startTime : timeSlot.endTime;
      if (payload.status !== TimeSlotStatus.EXPIRED && isDateTimeExpired(timeSlot.date, expiryTime)) {
        throw new BadRequestException({
          message: `Cannot update an expired time slot to ${payload.status}.`,
          error: 'Time Slot Expired',
        } as BaseException);
      }

      const validTransition = releasingAppointmentSlot
        ? timeSlot.status === TimeSlotStatus.HELD || timeSlot.status === TimeSlotStatus.BOOKED
        : allowed.includes(payload.status);
      if (!validTransition) {
        throw new BadRequestException({
          message: `Cannot change time slot status from ${timeSlot.status} to ${payload.status}.`,
          error: 'Invalid Time Slot Status Transition',
        } as BaseException);
      }

      timeSlot.status = payload.status;
      if (releasingAppointmentSlot) {
        timeSlot.holdAppointmentId = null;
      }

      const { holdAppointmentId: _holdAppointmentId, ...updatedTimeSlot } = await repository.save(timeSlot);

      return {
        timeSlot: updatedTimeSlot,
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'TimeSlot',
      });
    }
  }

  async recordAppointmentHold({ timeSlotId, appointmentId, manager }: TimeSlotAppointmentHoldPayload): Promise<void> {
    await this.getRepository(manager).update(timeSlotId, {
      holdAppointmentId: appointmentId,
    });
  }

  async releaseAppointmentHold({ timeSlotId, appointmentId, manager }: TimeSlotAppointmentHoldPayload): Promise<void> {
    const repository = this.getRepository(manager);
    const timeSlot = await repository.findOne({
      where: { id: timeSlotId, status: TimeSlotStatus.HELD, holdAppointmentId: appointmentId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!timeSlot) {
      return;
    }

    const startsAt = combineDateAndTime(timeSlot.date, timeSlot.startTime);
    await repository.update(timeSlot.id, {
      status: startsAt <= getServerDateTime() ? TimeSlotStatus.EXPIRED : TimeSlotStatus.AVAILABLE,
      holdAppointmentId: null,
    });
  }

  /**
   * Soft-delete a time slot.
   */
  async deleteTimeSlot(payload: DeleteTimeSlotPayload): Promise<void> {
    const repository = this.getRepository(payload.manager);

    const result = await repository.softDelete({
      id: payload.id,
    });

    if (result.affected === 0) {
      throw new NotFoundException({
        message: 'Time slot not found in database.',
        error: 'Time Slot Not Found',
      } as BaseException);
    }
  }

  /**
   * Expire past time slots.
   */
  async expireTimeSlots(): Promise<void> {
    const repository = this.getRepository();

    const currentDate = getServerDate();
    const currentTime = getServerTime();

    await repository
      .createQueryBuilder()
      .update(TimeSlot)
      .set({
        status: TimeSlotStatus.EXPIRED,
      })
      .where('status != :expiredStatus', {
        expiredStatus: TimeSlotStatus.EXPIRED,
      })
      .andWhere('(date < :currentDate OR (date = :currentDate AND startTime <= :currentTime))', {
        currentDate,
        currentTime,
      })
      .execute();
  }
}
