import { ConflictException, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Clinic } from '@/modules/clinic/entities';
import { ClinicStatus } from '@/modules/clinic/enums';
import { Doctor } from '@/modules/doctor/entities';
import { DoctorStatus } from '@/modules/doctor/enums';
import { DoctorClinic } from '@/modules/doctor-clinic/entities';
import { DoctorSchedule } from '../entities';

export async function lockScheduleParents(
  manager: EntityManager,
  candidate: Pick<DoctorClinic, 'id' | 'doctorId' | 'clinicId'>,
) {
  const doctor = await manager.findOne(Doctor, {
    where: { id: candidate.doctorId },
    withDeleted: true,
    lock: { mode: 'pessimistic_write' },
  });
  const clinic = await manager.findOne(Clinic, {
    where: { id: candidate.clinicId },
    withDeleted: true,
    lock: { mode: 'pessimistic_read' },
  });
  const link = await manager.findOne(DoctorClinic, {
    where: { id: candidate.id },
    withDeleted: true,
    lock: { mode: 'pessimistic_read' },
  });

  if (!doctor || !clinic || link?.doctorId !== doctor.id || link.clinicId !== clinic.id) {
    throw new ConflictException({
      message: 'The doctor and clinic relationship changed.',
      error: 'Doctor Clinic Relationship Changed',
    });
  }

  return {
    link,
    parentsActive:
      !doctor.deletedAt &&
      doctor.status === DoctorStatus.ACTIVE &&
      !clinic.deletedAt &&
      clinic.status === ClinicStatus.ACTIVE &&
      !link.deletedAt,
  };
}

export async function lockSchedule(manager: EntityManager, id: string) {
  const candidate = await manager.findOne(DoctorSchedule, {
    where: { id },
    relations: { doctorClinic: true },
    withDeleted: true,
  });
  if (!candidate?.doctorClinic) {
    throw new NotFoundException({
      message: 'Doctor schedule not found in database.',
      error: 'Doctor Schedule Not Found',
    });
  }

  const { parentsActive, link } = await lockScheduleParents(manager, candidate.doctorClinic);
  const schedule = await manager.findOne(DoctorSchedule, {
    where: { id },
    withDeleted: true,
    lock: { mode: 'pessimistic_write' },
  });
  if (schedule?.doctorClinicId !== link.id) {
    throw new ConflictException({
      message: 'The schedule relationship changed.',
      error: 'Schedule Relationship Changed',
    });
  }
  return { schedule, parentsActive };
}
