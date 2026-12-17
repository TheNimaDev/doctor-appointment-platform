import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ForeignKey,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { TimeSlotStatus } from '../enums';
import { DoctorSchedule } from '@/modules/doctor-schedule/entities';
import { Appointment } from '@/modules/appointment/entities';

@Entity('time_slots')
@Unique(['scheduleId', 'date', 'startTime'])
export class TimeSlot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  scheduleId: string;

  @ManyToOne(() => DoctorSchedule, (schedule) => schedule.timeSlots, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'scheduleId' })
  schedule: DoctorSchedule;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({
    type: 'enum',
    enum: TimeSlotStatus,
    default: TimeSlotStatus.AVAILABLE,
  })
  status: TimeSlotStatus;

  @Column({ type: 'uuid', length: 36, nullable: true, select: false })
  @Index('IDX_time_slots_hold_appointment')
  @ForeignKey(() => Appointment, { name: 'FK_time_slots_hold_appointment', onDelete: 'SET NULL' })
  holdAppointmentId: string | null;

  @OneToMany(() => Appointment, (appointment) => appointment.timeSlot)
  appointments: Appointment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
