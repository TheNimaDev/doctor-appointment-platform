import { EntityManager } from 'typeorm';
import { TimeSlot } from '@/modules/time-slot/entities';
import { TimeSlotStatus } from '@/modules/time-slot/enums';

/** TimeSlot without relation data or internal hold ownership. */
export type SafeTimeSlot = Omit<TimeSlot, 'schedule' | 'appointments' | 'holdAppointmentId'>;

/** TimeSlot API response. */
export interface TimeSlotResponse {
  timeSlot: SafeTimeSlot;
}

/** Multiple TimeSlots API response. */
export interface TimeSlotsResponse {
  timeSlots: SafeTimeSlot[];
}

/** Parameters for ensuring time slots. */
export interface EnsureTimeSlotsPayload {
  doctorId: string;
  startDate: string;
  endDate: string;
}

type TimeSlotReadFilter =
  | { publicAvailability: true; status?: never }
  | { publicAvailability?: false; status?: TimeSlotStatus };

/** Parameters for getting a time slot by ID. */
export type GetTimeSlotByIdPayload = TimeSlotReadFilter & {
  id: string;
  manager?: EntityManager;
};

/** Parameters for finding time slots by clinic and doctor. */
export type FindTimeSlotsByClinicAndDoctorPayload = TimeSlotReadFilter & {
  doctorId: string;
  clinicId: string;
  date?: string;
  manager?: EntityManager;
};

/** Parameters for finding all time slots by clinic or doctor. */
export type FindTimeSlotsByClinicOrDoctorPayload = TimeSlotIdentifier & TimeSlotReadFilter & {
  date?: string;
  manager?: EntityManager;
};

/** Parameters for updating a time slot's status within a transaction. */
export interface UpdateTimeSlotStatusHandlerPayload {
  id: string;
  status: TimeSlotStatus;
}

/** Parameters for updating a time slot's status. */
export interface UpdateTimeSlotStatusPayload {
  id: string;
  status: TimeSlotStatus;
  manager?: EntityManager;
  appointmentId?: string;
}

/** Ownership of a slot held for an appointment, written in the appointment transaction. */
export interface TimeSlotAppointmentHoldPayload {
  timeSlotId: string;
  appointmentId: string;
  manager: EntityManager;
}

/** Parameters for deleting a time slot. */
export interface DeleteTimeSlotPayload {
  id: string;
  manager?: EntityManager;
}

/**
 * Identifies a time slot by either clinic ID or doctor ID.
 */
export type TimeSlotIdentifier =
  | {
      clinicId: string;
      doctorId?: never;
    }
  | {
      clinicId?: never;
      doctorId: string;
    };
