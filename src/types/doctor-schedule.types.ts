import { EntityManager } from 'typeorm';
import { DoctorSchedule } from '@/modules/doctor-schedule/entities';
import { DayOfWeek, ScheduleStatus } from '@/modules/doctor-schedule/enums';

/** Doctor schedule without relation data. */
export type SafeDoctorSchedule = Omit<DoctorSchedule, 'doctorClinic' | 'timeSlots'>;

/** Doctor schedule API response. */
export interface DoctorScheduleResponse {
  doctorSchedule: SafeDoctorSchedule;
}

/** Multiple doctor schedules API response. */
export interface DoctorSchedulesResponse {
  doctorSchedules: SafeDoctorSchedule[];
}

export interface DoctorScheduleWriteOptions {
  manager?: EntityManager;
}

/** Parameters for creating a doctor schedule. */
export type CreateDoctorSchedulePayload = DoctorScheduleWriteOptions & {
  doctorId: string;
  clinicId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  slotDuration: number;
};

/** Parameters for updating a doctor schedule. */
export type UpdateDoctorSchedulePayload = DoctorScheduleWriteOptions & {
  id: string;
  dayOfWeek?: DayOfWeek;
  startTime?: string;
  endTime?: string;
  slotDuration?: number;
};

/** Parameters for finding a doctor active schedule by ID. */
export interface FindActiveDoctorScheduleByIdPayload {
  id: string;
  manager?: EntityManager;
}

/** Parameters for finding a doctor schedule by ID. */
export type FindDoctorScheduleByIdPayload = {
  id: string;
  manager?: EntityManager;
};

/** Parameters for finding active clinic schedules. */
export type FindActiveClinicSchedulesPayload = {
  clinicId: string;
  manager?: EntityManager;
};

/** Parameters for finding clinic schedules. */
export type FindClinicSchedulesPayload = {
  clinicId: string;
  manager?: EntityManager;
};

/** Parameters for finding active doctor schedules. */
export type FindActiveDoctorSchedulesPayload = {
  doctorId: string;
  manager?: EntityManager;
};

/** Parameters for finding doctor schedules. */
export type FindDoctorSchedulesPayload = {
  doctorId: string;
  manager?: EntityManager;
};

/** Parameters for finding active doctor-clinic schedules. */
export type FindActiveDoctorClinicSchedulesPayload = {
  doctorId: string;
  clinicId: string;
  manager?: EntityManager;
};

/** Parameters for finding doctor-clinic schedules. */
export type FindDoctorClinicSchedulesPayload = {
  doctorId: string;
  clinicId: string;
  manager?: EntityManager;
};

/** Parameters for updating a doctor schedule status. */
export type UpdateDoctorScheduleStatusPayload = DoctorScheduleWriteOptions & {
  id: string;
  status: ScheduleStatus;
};

/** Parameters for deleting a doctor schedule. */
export type DeleteDoctorSchedulePayload = DoctorScheduleWriteOptions & {
  id: string;
};

/** Parameters for finding all doctor schedules. */
export interface FindAllDoctorSchedulesPayload {
  status?: ScheduleStatus;
  manager?: EntityManager;
}
