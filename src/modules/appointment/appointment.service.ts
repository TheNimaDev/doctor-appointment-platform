import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, LessThanOrEqual, Repository } from 'typeorm';
import { Appointment } from './entities';
import { checkDatabaseError, getServerDateTime } from '@/lib';
import {
  BaseException,
  FindAppointmentByIdPayload,
  FindAppointmentsPayload,
  AppointmentReservationResponse,
  AppointmentResponse,
  AppointmentsResponse,
  ReserveAppointmentPayload,
  FindPatientAppointmentsPayload,
  FindDoctorAppointmentsPayload,
  UpdateAppointmentStatusPayload,
  HandleAppointmentStatusPayload,
  FindMyClinicAppointmentsPayload,
} from '@/types';
import { TimeSlotService } from '@/modules/time-slot/time-slot.service';
import { TimeSlotStatus } from '@/modules/time-slot/enums';
import { DatabaseService } from '@/modules/database/database.service';
import { DoctorService } from '@/modules/doctor/doctor.service';
import { DoctorStatus } from '@/modules/doctor/enums';
import { Clinic } from '@/modules/clinic/entities';
import { ClinicStatus } from '@/modules/clinic/enums';
import { DoctorClinic } from '@/modules/doctor-clinic/entities';
import { DoctorSchedule } from '@/modules/doctor-schedule/entities';
import { ScheduleStatus } from '@/modules/doctor-schedule/enums';
import { AppointmentStatus } from './enums';
import { APPOINTMENT_ALLOWED_TRANSITIONS } from './constants';
import { PatientService } from '../patient/patient.service';
import ms from 'ms';
import { PaymentService } from '../payment/payment.service';
import { PaymentStatus } from '../payment/enums';
import { DoctorScheduleService } from '../doctor-schedule/doctor-schedule.service';
import { DoctorClinicService } from '../doctor-clinic/doctor-clinic.service';
import { matchesScheduleSlot } from '@/modules/doctor-schedule/utils/schedule-intervals';

@Injectable()
export class AppointmentService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,

    private readonly databaseService: DatabaseService,
    private readonly timeSlotService: TimeSlotService,
    private readonly doctorService: DoctorService,
    private readonly doctorScheduleService: DoctorScheduleService,
    private readonly doctorClinicService: DoctorClinicService,
    private readonly patientService: PatientService,
    private readonly paymentService: PaymentService,
  ) {}

  /**
   * Get the appropriate Appointment repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<Appointment> {
    return manager?.getRepository(Appointment) ?? this.appointmentRepository;
  }

  /**
   * Get all appointments from the authenticated admin's clinic.
   */
  async findMyClinicAppointments(payload: FindMyClinicAppointmentsPayload): Promise<AppointmentsResponse> {
    const repository = this.getRepository(payload.manager);

    const status = payload?.status ? payload.status : AppointmentStatus.PENDING;

    const appointments = await repository.find({
      where: {
        timeSlot: {
          schedule: {
            doctorClinic: {
              clinicId: payload.clinicId,
            },
          },
        },
        status,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      appointments,
    };
  }

  /**
   * Get all appointments.
   */
  async findAll(payload: FindAppointmentsPayload): Promise<AppointmentsResponse> {
    const repository = this.getRepository(payload.manager);

    const status = payload?.status ? payload.status : AppointmentStatus.PENDING;

    const appointments = await repository.find({
      where: {
        status,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      appointments,
    };
  }

  /**
   * Get an appointment by ID.
   */
  async getById(payload: FindAppointmentByIdPayload): Promise<AppointmentResponse> {
    const repository = this.getRepository(payload.manager);

    const appointment = await repository.findOne({
      where: {
        id: payload.id,
      },
    });

    if (!appointment) {
      throw new NotFoundException({
        message: 'Appointment not found in database.',
        error: 'Appointment Not Found',
      } as BaseException);
    }

    return {
      appointment,
    };
  }

  /**
   * Reserve an appointment.
   */
  async reserveAppointment(payload: ReserveAppointmentPayload): Promise<AppointmentReservationResponse> {
    try {
      return await this.databaseService.dataSource.transaction('READ COMMITTED', async (manager) => {
        const repository = this.getRepository(manager);
        const { timeSlot: candidate } = await this.timeSlotService.getById({ id: payload.timeSlotId, manager });

        const { doctorSchedule } = await this.doctorScheduleService.getById({
          id: candidate.scheduleId,
          manager,
        });

        const { doctorClinic } = await this.doctorClinicService.findById({
          id: doctorSchedule.doctorClinicId,
          manager,
        });

        const { doctor } = await this.doctorService.findById({
          id: doctorClinic.doctorId,
          status: DoctorStatus.ACTIVE,
          manager,
          lockForUpdate: true,
        });

        const clinic = await manager.findOne(Clinic, {
          where: { id: doctorClinic.clinicId },
          lock: { mode: 'pessimistic_read' },
        });
        const currentDoctorClinic = await manager.findOne(DoctorClinic, {
          where: { id: doctorClinic.id },
          lock: { mode: 'pessimistic_read' },
        });
        const currentSchedule = await manager.findOne(DoctorSchedule, {
          where: { id: doctorSchedule.id },
          lock: { mode: 'pessimistic_read' },
        });

        if (
          clinic?.status !== ClinicStatus.ACTIVE ||
          currentDoctorClinic?.doctorId !== doctor.id ||
          currentDoctorClinic.clinicId !== clinic.id ||
          currentSchedule?.doctorClinicId !== currentDoctorClinic.id ||
          currentSchedule.status !== ScheduleStatus.ACTIVE
        ) {
          throw new ConflictException({
            message: 'The time slot is no longer associated with an active schedule, doctor and clinic.',
            error: 'Time Slot Schedule Unavailable',
          } satisfies BaseException);
        }

        const { timeSlot } = await this.timeSlotService.updateStatus({
          id: candidate.id,
          status: TimeSlotStatus.HELD,
          manager,
        });

        if (timeSlot.scheduleId !== currentSchedule.id) {
          throw new ConflictException({
            message: 'The time slot schedule changed during reservation.',
            error: 'Time Slot Schedule Changed',
          } satisfies BaseException);
        }

        if (!matchesScheduleSlot(currentSchedule, timeSlot)) {
          throw new ConflictException({
            message: 'The time slot no longer matches the current schedule.',
            error: 'Time Slot Schedule Changed',
          } satisfies BaseException);
        }

        const overlaps = await repository
          .createQueryBuilder('appointment')
          .withDeleted()
          .innerJoin('appointment.timeSlot', 'slot')
          .innerJoin('slot.schedule', 'schedule')
          .innerJoin('schedule.doctorClinic', 'doctorClinic')
          .where('appointment.deletedAt IS NULL')
          .andWhere('doctorClinic.doctorId = :doctorId', { doctorId: doctor.id })
          .andWhere('slot.date = :date AND slot.startTime < :endTime AND slot.endTime > :startTime', {
            date: timeSlot.date,
            startTime: timeSlot.startTime,
            endTime: timeSlot.endTime,
          })
          .andWhere('appointment.status NOT IN (:...releasedStatuses)', {
            releasedStatuses: [AppointmentStatus.CANCELLED, AppointmentStatus.EXPIRED],
          })
          .getExists();

        if (overlaps) {
          throw new ConflictException({
            message: 'The doctor already has an appointment that overlaps this time slot.',
            error: 'Overlapping Doctor Appointment',
          } satisfies BaseException);
        }

        const { patient } = await this.patientService.findById({
          id: payload.patientId,
          manager,
        });

        const appointment = repository.create({
          patientId: patient.id,
          timeSlotId: timeSlot.id,
          notes: payload.notes,
          expiresAt: new Date(getServerDateTime().getTime() + ms('10m')),
        });

        const savedAppointment = await repository.save(appointment);

        await this.timeSlotService.recordAppointmentHold({
          timeSlotId: timeSlot.id,
          appointmentId: savedAppointment.id,
          manager,
        });

        const { payment } = await this.paymentService.create({
          appointmentId: savedAppointment.id,
          amount: doctor.consultationFee,
          manager,
        });

        return { appointment: savedAppointment, paymentId: payment.id };
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Appointment',
      });
    }
  }

  /**
   * Get all appointments belonging to a patient.
   */
  async findPatientAppointments(payload: FindPatientAppointmentsPayload): Promise<AppointmentsResponse> {
    const repository = this.getRepository(payload.manager);

    const appointments = await repository.find({
      where: {
        patientId: payload.patientId,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      appointments,
    };
  }

  /**
   * Get all appointments belonging to a doctor.
   */
  async findDoctorAppointments(payload: FindDoctorAppointmentsPayload): Promise<AppointmentsResponse> {
    const repository = this.getRepository(payload.manager);

    const appointments = await repository.find({
      where: {
        timeSlot: {
          schedule: {
            doctorClinic: {
              doctorId: payload.doctorId,
            },
          },
        },
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      appointments,
    };
  }

  /**
   * Update an appointment's status and handle related time slot changes.
   */
  async handleAppointmentStatus(payload: HandleAppointmentStatusPayload): Promise<AppointmentResponse> {
    return this.databaseService.dataSource.transaction(async (manager) => {
      const { appointment } = await this.updateStatusAppointment({
        id: payload.id,
        status: payload.status,
        reason: payload.reason,
        manager,
      });

      if (payload.status === AppointmentStatus.CANCELLED) {
        await this.timeSlotService.updateStatus({
          id: appointment.timeSlotId,
          status: TimeSlotStatus.AVAILABLE,
          appointmentId: appointment.id,
          manager,
        });
      }

      return {
        appointment,
      };
    });
  }

  /**
   * Update an appointment's status.
   */
  async updateStatusAppointment(payload: UpdateAppointmentStatusPayload): Promise<AppointmentResponse> {
    const repository = this.getRepository(payload.manager);

    try {
      const appointment = await repository
        .createQueryBuilder('appointment')
        .setLock('pessimistic_write')
        .where('appointment.id = :id', { id: payload.id })
        .getOne();

      if (!appointment) {
        throw new NotFoundException({
          message: 'Appointment not found in database.',
          error: 'Appointment Not Found',
        } as BaseException);
      }

      const allowed = APPOINTMENT_ALLOWED_TRANSITIONS[appointment.status];

      if (!allowed.includes(payload.status)) {
        throw new BadRequestException({
          message: `Cannot change appointment status from ${appointment.status} to ${payload.status}.`,
          error: 'Invalid Appointment Status Transition',
        } as BaseException);
      }

      if (payload.status === AppointmentStatus.CONFIRMED) {
        const { payment } = await this.paymentService.findByAppointmentId({
          appointmentId: appointment.id,
          manager: payload.manager,
          lockForUpdate: true,
        });

        if (payment.status !== PaymentStatus.SUCCESS) {
          throw new BadRequestException({
            message: 'A successful payment is required to confirm the appointment.',
            error: 'Payment Not Successful',
          } as BaseException);
        }

        await this.timeSlotService.updateStatus({
          id: appointment.timeSlotId,
          status: TimeSlotStatus.BOOKED,
          appointmentId: appointment.id,
          manager: payload.manager,
        });
      }

      appointment.status = payload.status;

      if (payload.status === AppointmentStatus.CANCELLED) {
        appointment.cancellationReason = payload.reason;
        appointment.cancelledAt = getServerDateTime();
      }

      const updatedAppointment = await repository.save(appointment);

      return {
        appointment: updatedAppointment,
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      checkDatabaseError({
        e: error as Error,
        mainResource: 'Appointment',
      });
    }
  }

  /**
   * Expire appointments whose payment deadline has passed.
   */
  async expireAppointments(): Promise<void> {
    const now = getServerDateTime();
    const expiredPending = {
      status: AppointmentStatus.PENDING,
      expiresAt: LessThanOrEqual(now),
    };
    const candidates = await this.appointmentRepository.find({
      select: { id: true },
      where: expiredPending,
    });

    for (const { id } of candidates) {
      await this.databaseService.dataSource.transaction(async (manager) => {
        const repository = this.getRepository(manager);
        const appointment = await repository.findOne({
          where: { id, ...expiredPending },
          lock: { mode: 'pessimistic_write' },
        });
        if (!appointment) {
          return;
        }

        await repository.update(appointment.id, { status: AppointmentStatus.EXPIRED });
        await this.timeSlotService.releaseAppointmentHold({
          timeSlotId: appointment.timeSlotId,
          appointmentId: appointment.id,
          manager,
        });
      });
    }
  }
}
