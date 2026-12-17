import { In, MoreThanOrEqual, type EntityManager } from 'typeorm';
import { combineDateAndTime, getServerDate } from '@/lib/utils/date.util';
import { Appointment } from '@/modules/appointment/entities';
import type { DoctorSchedule } from '@/modules/doctor-schedule/entities';
import { TimeSlot } from '../entities';
import { TimeSlotStatus } from '../enums';
import { canReconcileSlot, planScheduleSlotChanges } from './slot-reconciliation-plan';

/** Reconcile under the caller's READ COMMITTED transaction after it locks the schedule chain. */
export async function reconcileScheduleSlots(
  manager: EntityManager,
  schedule: DoctorSchedule,
  parentsActive: boolean,
  window?: { startDate: string; endDate: string },
): Promise<void> {
  const repository = manager.getRepository(TimeSlot);
  const today = getServerDate();
  const candidates = await repository.find({
    select: { id: true },
    where: { scheduleId: schedule.id, date: MoreThanOrEqual(today) },
    order: { date: 'ASC', startTime: 'ASC', id: 'ASC' },
    withDeleted: true,
  });
  const existing: TimeSlot[] = [];
  for (const { id } of candidates) {
    const slot = await repository
      .createQueryBuilder('slot')
      .withDeleted()
      .addSelect('slot.holdAppointmentId')
      .where('slot.id = :id AND slot.scheduleId = :scheduleId', { id, scheduleId: schedule.id })
      .setLock('pessimistic_write')
      .getOne();
    if (slot) existing.push(slot);
  }

  const now = new Date();
  const future = existing.filter((slot) => combineDateAndTime(slot.date, slot.startTime) > now);
  const mutable = future.filter(canReconcileSlot);
  const history = mutable.length
    ? await manager.find(Appointment, {
        select: { timeSlotId: true },
        where: { timeSlotId: In(mutable.map(({ id }) => id)) },
        withDeleted: true,
      })
    : [];
  const { changes, missing } = planScheduleSlotChanges({
    schedule,
    parentsActive,
    future,
    historicalIds: new Set(history.map(({ timeSlotId }) => timeSlotId)),
    today,
    now,
    window,
  });

  for (const change of changes) {
    if (change.operation === 'update') {
      await repository.update(change.id, { endTime: change.endTime, deletedAt: null });
    } else if (change.operation === 'softDelete') {
      await repository.softDelete(change.id);
    }
  }

  if (missing.length) {
    await repository.insert(
      missing.map((slot) => ({ ...slot, scheduleId: schedule.id, status: TimeSlotStatus.AVAILABLE })),
    );
  }
}
