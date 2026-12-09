import { MigrationInterface, QueryRunner } from 'typeorm';

export class TrackTimeSlotHoldAppointment1796803200000 implements MigrationInterface {
  name = 'TrackTimeSlotHoldAppointment1796803200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('time_slots', 'holdAppointmentId'))) {
      await queryRunner.query(`
        ALTER TABLE time_slots
        ADD COLUMN holdAppointmentId varchar(36) NULL,
        ADD INDEX IDX_time_slots_hold_appointment (holdAppointmentId),
        ADD CONSTRAINT FK_time_slots_hold_appointment
          FOREIGN KEY (holdAppointmentId) REFERENCES appointments (id) ON DELETE SET NULL ON UPDATE NO ACTION
      `);
    }

    // A held slot with multiple possible owners cannot be assigned safely from legacy data.
    await queryRunner.query(`
      UPDATE time_slots AS slot
      INNER JOIN (
        SELECT timeSlotId, MIN(id) AS appointmentId
        FROM appointments
        WHERE status NOT IN ('CANCELLED', 'EXPIRED')
        GROUP BY timeSlotId
        HAVING COUNT(*) = 1 AND COUNT(deletedAt) = 0
      ) AS reservation ON reservation.timeSlotId = slot.id
      SET slot.holdAppointmentId = reservation.appointmentId
      WHERE slot.status = 'HELD' AND slot.deletedAt IS NULL AND slot.holdAppointmentId IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE time_slots
      DROP FOREIGN KEY FK_time_slots_hold_appointment,
      DROP INDEX IDX_time_slots_hold_appointment,
      DROP COLUMN holdAppointmentId
    `);
  }
}
