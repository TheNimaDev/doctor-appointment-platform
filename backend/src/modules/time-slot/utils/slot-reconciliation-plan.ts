import { addDays, combineDateAndTime } from '@/lib/utils/date.util';
import type { DoctorSchedule } from '@/modules/doctor-schedule/entities';
import {
  getScheduleSlotIntervals,
  matchesScheduleSlot,
  type SlotInterval,
} from '@/modules/doctor-schedule/utils/schedule-intervals';
import type { TimeSlot } from '../entities';
import { TimeSlotStatus } from '../enums';

interface ReconciliationPlanPayload {
  schedule: DoctorSchedule;
  parentsActive: boolean;
  future: TimeSlot[];
  historicalIds: ReadonlySet<string>;
  today: string;
  now: Date;
  window?: { startDate: string; endDate: string };
}

type SlotChange = { operation: 'update'; id: string; endTime: string } | { operation: 'softDelete'; id: string };

export function canReconcileSlot(slot: Pick<TimeSlot, 'status' | 'holdAppointmentId'>): boolean {
  return slot.status === TimeSlotStatus.AVAILABLE && !slot.holdAppointmentId;
}

export function planScheduleSlotChanges(payload: ReconciliationPlanPayload) {
  const { schedule, parentsActive, future, historicalIds, today, now, window } = payload;
  const key = (slot: SlotInterval) => `${slot.date}T${slot.startTime}`;
  const existingKeys = new Set(future.map(key));
  const desired = new Map<string, SlotInterval>();

  if (parentsActive) {
    const { startDate, endDate } = window ?? { startDate: today, endDate: addDays(today, 6) };
    for (let date = startDate < today ? today : startDate; date <= endDate; date = addDays(date, 1)) {
      for (const slot of getScheduleSlotIntervals(schedule, date)) {
        if (combineDateAndTime(slot.date, slot.startTime) > now) desired.set(key(slot), slot);
      }
    }
  }

  const changes: SlotChange[] = [];
  for (const slot of future) {
    if (!canReconcileSlot(slot) || historicalIds.has(slot.id)) continue;
    const replacement = desired.get(key(slot));
    if (replacement && (slot.deletedAt || slot.endTime !== replacement.endTime)) {
      changes.push({ operation: 'update', id: slot.id, endTime: replacement.endTime });
    } else if (!replacement && !slot.deletedAt && (!parentsActive || !matchesScheduleSlot(schedule, slot))) {
      changes.push({ operation: 'softDelete', id: slot.id });
    }
  }

  const missing = [...desired.values()].filter((slot) => !existingKeys.has(key(slot)));
  return { changes, missing };
}
