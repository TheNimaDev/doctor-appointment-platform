import { combineDateAndTime, getDayOfWeek, minutesToTime, timeToMinutes } from '@/lib/utils/date.util';
import { SLOT_DURATION_MINUTES } from '../constants/doctor-schedule.constants';
import type { DoctorSchedule } from '../entities';
import { ScheduleStatus } from '../enums';

type SlotSchedule = Pick<
  DoctorSchedule,
  'status' | 'deletedAt' | 'dayOfWeek' | 'startTime' | 'endTime' | 'slotDuration'
>;

export interface SlotInterval {
  date: string;
  startTime: string;
  endTime: string;
}

function scheduleMinutesOnDate(schedule: SlotSchedule, date: string) {
  const duration = schedule.slotDuration;
  if (
    schedule.status !== ScheduleStatus.ACTIVE ||
    schedule.deletedAt ||
    !Number.isInteger(duration) ||
    duration < SLOT_DURATION_MINUTES.min ||
    duration > SLOT_DURATION_MINUTES.max ||
    getDayOfWeek(combineDateAndTime(date, '00:00:00')) !== schedule.dayOfWeek
  ) {
    return undefined;
  }

  return { start: timeToMinutes(schedule.startTime), end: timeToMinutes(schedule.endTime), duration };
}

export function getScheduleSlotIntervals(schedule: SlotSchedule, date: string): SlotInterval[] {
  const minutes = scheduleMinutesOnDate(schedule, date);
  if (!minutes) return [];

  const { start, end, duration } = minutes;
  const slots: SlotInterval[] = [];
  for (let minute = start; minute + duration <= end; minute += duration) {
    slots.push({ date, startTime: minutesToTime(minute), endTime: minutesToTime(minute + duration) });
  }
  return slots;
}

export function matchesScheduleSlot(schedule: SlotSchedule, slot: SlotInterval): boolean {
  const minutes = scheduleMinutesOnDate(schedule, slot.date);
  if (!minutes) return false;

  const { start, end, duration } = minutes;
  const slotStart = timeToMinutes(slot.startTime);
  const slotEnd = slotStart + duration;
  return (
    slotStart >= start &&
    slotEnd <= end &&
    (slotStart - start) % duration === 0 &&
    slot.startTime === minutesToTime(slotStart) &&
    slot.endTime === minutesToTime(slotEnd)
  );
}
