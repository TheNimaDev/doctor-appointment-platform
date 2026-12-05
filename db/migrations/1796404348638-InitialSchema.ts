import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796404348638 implements MigrationInterface {
  name = 'InitialSchema1796404348638';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const existingTables: unknown[] = await queryRunner.query(
      "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME <> 'migrations' LIMIT 1",
    );
    if (existingTables.length > 0) {
      throw new Error('The initial migration requires an empty database. Select a fresh database and retry.');
    }

    await queryRunner.query(`
            CREATE TABLE \`refresh_tokens\` (
                \`id\` varchar(36) NOT NULL,
                \`sessionId\` varchar(255) NOT NULL,
                \`tokenHash\` varchar(255) NOT NULL,
                \`expiresAt\` datetime NOT NULL,
                \`revokedAt\` datetime NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_56b91d98f71e3d1b649ed6e9f3\` (\`expiresAt\`),
                INDEX \`IDX_f3d36a88304869fbabacd8b6eb\` (\`sessionId\`, \`revokedAt\`, \`expiresAt\`),
                UNIQUE INDEX \`IDX_c25bc63d248ca90e8dcc1d92d0\` (\`tokenHash\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`sessions\` (
                \`id\` varchar(36) NOT NULL,
                \`userId\` varchar(255) NOT NULL,
                \`ipAddress\` varchar(45) NULL,
                \`userAgent\` text NULL,
                \`browser\` varchar(50) NULL,
                \`os\` varchar(50) NULL,
                \`device\` varchar(50) NULL,
                \`country\` varchar(100) NULL,
                \`city\` varchar(100) NULL,
                \`remember\` tinyint NOT NULL DEFAULT 0,
                \`lastActiveAt\` datetime NOT NULL,
                \`revokedAt\` datetime NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_9196001b8dcee41be3c82a1e20\` (\`userId\`, \`revokedAt\`),
                INDEX \`IDX_64684c017501e43ff4b54e6ea1\` (\`lastActiveAt\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`permissions\` (
                \`id\` varchar(36) NOT NULL,
                \`name\` varchar(150) NOT NULL,
                \`description\` varchar(255) NULL,
                \`module\` varchar(100) NOT NULL,
                \`action\` varchar(100) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_1c1e0637ecf1f6401beb9a68ab\` (\`action\`),
                INDEX \`IDX_8b634526cdd01f2adba6c7ac07\` (\`module\`),
                UNIQUE INDEX \`IDX_48ce552495d14eae9b187bb671\` (\`name\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`role_permissions\` (
                \`id\` varchar(36) NOT NULL,
                \`roleId\` varchar(255) NOT NULL,
                \`permissionId\` varchar(255) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_d430a02aad006d8a70f3acd7d0\` (\`roleId\`, \`permissionId\`),
                INDEX \`IDX_06792d0c62ce6b0203c03643cd\` (\`permissionId\`),
                INDEX \`IDX_b4599f8b8f548d35850afa2d12\` (\`roleId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`roles\` (
                \`id\` varchar(36) NOT NULL,
                \`name\` varchar(100) NOT NULL,
                \`description\` varchar(255) NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_648e3f5447f725579d7d4ffdfb\` (\`name\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`user_roles\` (
                \`id\` varchar(36) NOT NULL,
                \`userId\` varchar(255) NOT NULL,
                \`roleId\` varchar(255) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_88481b0c4ed9ada47e9fdd6747\` (\`userId\`, \`roleId\`),
                INDEX \`IDX_86033897c009fcca8b6505d6be\` (\`roleId\`),
                INDEX \`IDX_472b25323af01488f1f66a06b6\` (\`userId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`specialties\` (
                \`id\` varchar(36) NOT NULL,
                \`name\` varchar(100) NOT NULL,
                \`slug\` varchar(100) NOT NULL,
                \`description\` text NULL,
                \`icon\` varchar(255) NULL,
                \`status\` enum ('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_43c557331d12858021e87b719d\` (\`status\`),
                UNIQUE INDEX \`IDX_565f38f8b0417c7dbd40e42978\` (\`name\`),
                UNIQUE INDEX \`IDX_6678765a8dcfa5597a6cdf71eb\` (\`slug\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`doctor_specialties\` (
                \`id\` varchar(36) NOT NULL,
                \`doctorId\` varchar(255) NOT NULL,
                \`specialtyId\` varchar(255) NOT NULL,
                \`isPrimary\` tinyint NOT NULL DEFAULT 0,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_c1cbe7f2c990fef5101297f7a1\` (\`specialtyId\`),
                INDEX \`IDX_303fed363a1042188c05099eb1\` (\`doctorId\`),
                UNIQUE INDEX \`IDX_cf154381219fc07d4434b5ead3\` (\`doctorId\`, \`specialtyId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`doctors\` (
                \`id\` varchar(36) NOT NULL,
                \`userId\` varchar(255) NOT NULL,
                \`medicalCode\` varchar(50) NOT NULL,
                \`bio\` text NULL,
                \`experienceYears\` int NOT NULL,
                \`consultationFee\` decimal(10, 2) NOT NULL,
                \`ratingAverage\` decimal(3, 2) NOT NULL DEFAULT '0.00',
                \`reviewCount\` int NOT NULL DEFAULT '0',
                \`status\` enum (
                    'ACTIVE',
                    'INACTIVE',
                    'SUSPENDED',
                    'PENDING_VERIFICATION'
                ) NOT NULL DEFAULT 'PENDING_VERIFICATION',
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_962c40e2b4f802b8ec40a0d66e\` (\`ratingAverage\`),
                INDEX \`IDX_bb6b34d0edf46148f12dcd0868\` (\`status\`),
                UNIQUE INDEX \`IDX_55651e05e46413d510215535ed\` (\`userId\`),
                UNIQUE INDEX \`IDX_29df412935a80f2ef27a68f7ec\` (\`medicalCode\`),
                UNIQUE INDEX \`REL_55651e05e46413d510215535ed\` (\`userId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`patients\` (
                \`id\` varchar(36) NOT NULL,
                \`userId\` varchar(255) NOT NULL,
                \`nationalCode\` varchar(10) NOT NULL,
                \`birthDate\` date NULL,
                \`gender\` enum ('MALE', 'FEMALE', 'OTHER') NOT NULL,
                \`bloodType\` enum (
                    'A_POSITIVE',
                    'A_NEGATIVE',
                    'B_POSITIVE',
                    'B_NEGATIVE',
                    'AB_POSITIVE',
                    'AB_NEGATIVE',
                    'O_POSITIVE',
                    'O_NEGATIVE'
                ) NULL,
                \`emergencyContactName\` varchar(100) NULL,
                \`emergencyContactPhone\` varchar(20) NULL,
                \`address\` text NULL,
                \`city\` varchar(100) NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_bfa842b49716926e581e54ff2d\` (\`city\`),
                UNIQUE INDEX \`IDX_e93386dc203c19786302c2264a\` (\`nationalCode\`),
                UNIQUE INDEX \`IDX_2c24c3490a26d04b0d70f92057\` (\`userId\`),
                UNIQUE INDEX \`REL_2c24c3490a26d04b0d70f92057\` (\`userId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` varchar(36) NOT NULL,
                \`firstName\` varchar(100) NOT NULL,
                \`lastName\` varchar(100) NOT NULL,
                \`email\` varchar(255) NOT NULL,
                \`password\` varchar(255) NOT NULL,
                \`avatarId\` varchar(255) NULL,
                \`status\` enum ('ACTIVE', 'PENDING_VERIFICATION', 'BLOCKED') NOT NULL DEFAULT 'PENDING_VERIFICATION',
                \`lastLoginAt\` datetime NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_3676155292d72c67cd4e090514\` (\`status\`),
                UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`clinics\` (
                \`id\` varchar(36) NOT NULL,
                \`ownerId\` varchar(255) NOT NULL,
                \`name\` varchar(150) NOT NULL,
                \`address\` text NOT NULL,
                \`city\` varchar(100) NOT NULL,
                \`phone\` varchar(20) NULL,
                \`latitude\` decimal(10, 8) NULL,
                \`longitude\` decimal(11, 8) NULL,
                \`description\` text NULL,
                \`status\` enum ('ACTIVE', 'INACTIVE', 'PENDING') NOT NULL DEFAULT 'PENDING',
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_a3a497d43b80e5f34675aacef7\` (\`status\`),
                INDEX \`IDX_a2d0518524fc6a19d8e328f683\` (\`city\`),
                UNIQUE INDEX \`IDX_3117a13727ec3247fa47cc40e9\` (\`ownerId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`doctor_clinics\` (
                \`id\` varchar(36) NOT NULL,
                \`doctorId\` varchar(255) NOT NULL,
                \`clinicId\` varchar(255) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_bc39436050f91183e5fee76f7a\` (\`clinicId\`),
                INDEX \`IDX_1b97548d6d7384014b4f031829\` (\`doctorId\`),
                UNIQUE INDEX \`IDX_d2c2af287983e9a39c19441d32\` (\`doctorId\`, \`clinicId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`doctor_schedules\` (
                \`id\` varchar(36) NOT NULL,
                \`doctorClinicId\` varchar(255) NOT NULL,
                \`dayOfWeek\` enum (
                    'SATURDAY',
                    'SUNDAY',
                    'MONDAY',
                    'TUESDAY',
                    'WEDNESDAY',
                    'THURSDAY',
                    'FRIDAY'
                ) NOT NULL,
                \`startTime\` time NOT NULL,
                \`endTime\` time NOT NULL,
                \`slotDuration\` int NOT NULL,
                \`status\` enum ('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_03b63dc5bca206aedf87549fac\` (\`status\`),
                INDEX \`IDX_870d444f78609ffa83803bdc49\` (\`dayOfWeek\`),
                INDEX \`IDX_787048b029164fe48281b90d9c\` (\`doctorClinicId\`),
                UNIQUE INDEX \`IDX_6c81286e0433bc7e58035c8c60\` (
                    \`doctorClinicId\`,
                    \`dayOfWeek\`,
                    \`startTime\`,
                    \`endTime\`
                ),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`time_slots\` (
                \`id\` varchar(36) NOT NULL,
                \`scheduleId\` varchar(255) NOT NULL,
                \`date\` date NOT NULL,
                \`startTime\` time NOT NULL,
                \`endTime\` time NOT NULL,
                \`status\` enum (
                    'AVAILABLE',
                    'HELD',
                    'BOOKED',
                    'BLOCKED',
                    'EXPIRED'
                ) NOT NULL DEFAULT 'AVAILABLE',
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_5e13f976cde5b0c9b8e38f84c7\` (\`scheduleId\`, \`date\`, \`startTime\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`medical_records\` (
                \`id\` varchar(36) NOT NULL,
                \`appointmentId\` varchar(255) NOT NULL,
                \`diagnosis\` text NOT NULL,
                \`description\` text NULL,
                \`notes\` text NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_31bef5f9acc117db52116ee09b\` (\`appointmentId\`),
                UNIQUE INDEX \`REL_31bef5f9acc117db52116ee09b\` (\`appointmentId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`prescription_items\` (
                \`id\` varchar(36) NOT NULL,
                \`prescriptionId\` varchar(255) NOT NULL,
                \`medicineName\` varchar(255) NOT NULL,
                \`dosage\` varchar(100) NOT NULL,
                \`usage\` text NOT NULL,
                \`duration\` varchar(100) NULL,
                \`quantity\` int NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_8f604306272f41c9be46cca436\` (\`prescriptionId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`prescriptions\` (
                \`id\` varchar(36) NOT NULL,
                \`appointmentId\` varchar(255) NOT NULL,
                \`notes\` text NULL,
                \`pdfFileId\` varchar(255) NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                UNIQUE INDEX \`IDX_5c22ff49adf67549a85db811a7\` (\`appointmentId\`),
                UNIQUE INDEX \`REL_5c22ff49adf67549a85db811a7\` (\`appointmentId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`transactions\` (
                \`id\` varchar(36) NOT NULL,
                \`paymentId\` varchar(255) NOT NULL,
                \`trackId\` varchar(255) NOT NULL,
                \`gateway\` varchar(50) NOT NULL,
                \`amount\` decimal(12, 2) NOT NULL,
                \`status\` enum ('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
                \`referenceId\` varchar(255) NULL,
                \`response\` json NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_da87c55b3bbbe96c6ed88ea7ee\` (\`status\`),
                INDEX \`IDX_721af04ac41f7598ecb59f5e66\` (\`paymentId\`),
                UNIQUE INDEX \`IDX_91db7c7e49f6f55dff1040a9c3\` (\`gateway\`, \`trackId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`payments\` (
                \`id\` varchar(36) NOT NULL,
                \`appointmentId\` varchar(255) NOT NULL,
                \`amount\` decimal(12, 2) NOT NULL,
                \`status\` enum ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
                \`paidAt\` datetime NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_32b41cdb985a296213e9a928b5\` (\`status\`),
                UNIQUE INDEX \`IDX_90213a20c94916e46cd2131364\` (\`appointmentId\`),
                UNIQUE INDEX \`REL_90213a20c94916e46cd2131364\` (\`appointmentId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`appointments\` (
                \`id\` varchar(36) NOT NULL,
                \`patientId\` varchar(255) NOT NULL,
                \`timeSlotId\` varchar(255) NOT NULL,
                \`status\` enum (
                    'PENDING',
                    'CONFIRMED',
                    'CANCELLED',
                    'COMPLETED',
                    'NO_SHOW',
                    'EXPIRED'
                ) NOT NULL DEFAULT 'PENDING',
                \`notes\` text NULL,
                \`expiresAt\` datetime NULL,
                \`cancelledAt\` datetime NULL,
                \`cancellationReason\` varchar(255) NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                INDEX \`IDX_dd8b6b57a12c3caab4d0f715a1\` (\`expiresAt\`),
                INDEX \`IDX_3007a47d97a542e63b3308a69b\` (\`status\`),
                INDEX \`IDX_1b351bdfbd715acbd061919967\` (\`timeSlotId\`),
                INDEX \`IDX_13c2e57cb81b44f062ba24df57\` (\`patientId\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`emails\` (
                \`id\` varchar(36) NOT NULL,
                \`userId\` varchar(255) NOT NULL,
                \`tokenHash\` varchar(255) NULL,
                \`type\` enum (
                    'EMAIL_VERIFICATION',
                    'PASSWORD_RESET',
                    'EMAIL_CHANGE_VERIFICATION'
                ) NOT NULL,
                \`status\` enum ('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
                \`expiresAt\` datetime NULL,
                \`usedAt\` datetime NULL,
                \`revokedAt\` datetime NULL,
                \`sentAt\` datetime NULL,
                \`failedAt\` datetime NULL,
                \`errorMessage\` text NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                INDEX \`IDX_84be554f3e3be855fef9c588d1\` (\`status\`),
                INDEX \`IDX_48b2ec6a365bc56c1abde6f956\` (\`expiresAt\`),
                INDEX \`IDX_ffca5eab084c5b39131e62d549\` (\`userId\`, \`type\`),
                UNIQUE INDEX \`IDX_014603cdbcd53114834ab09561\` (\`tokenHash\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`refresh_tokens\`
            ADD CONSTRAINT \`FK_b25a58a00578bd1b7a01623d2dd\` FOREIGN KEY (\`sessionId\`) REFERENCES \`sessions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`sessions\`
            ADD CONSTRAINT \`FK_57de40bc620f456c7311aa3a1e6\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`role_permissions\`
            ADD CONSTRAINT \`FK_b4599f8b8f548d35850afa2d12c\` FOREIGN KEY (\`roleId\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`role_permissions\`
            ADD CONSTRAINT \`FK_06792d0c62ce6b0203c03643cdd\` FOREIGN KEY (\`permissionId\`) REFERENCES \`permissions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`user_roles\`
            ADD CONSTRAINT \`FK_472b25323af01488f1f66a06b67\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`user_roles\`
            ADD CONSTRAINT \`FK_86033897c009fcca8b6505d6be2\` FOREIGN KEY (\`roleId\`) REFERENCES \`roles\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_specialties\`
            ADD CONSTRAINT \`FK_303fed363a1042188c05099eb1a\` FOREIGN KEY (\`doctorId\`) REFERENCES \`doctors\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_specialties\`
            ADD CONSTRAINT \`FK_c1cbe7f2c990fef5101297f7a1c\` FOREIGN KEY (\`specialtyId\`) REFERENCES \`specialties\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctors\`
            ADD CONSTRAINT \`FK_55651e05e46413d510215535edf\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`patients\`
            ADD CONSTRAINT \`FK_2c24c3490a26d04b0d70f92057a\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`clinics\`
            ADD CONSTRAINT \`FK_3117a13727ec3247fa47cc40e95\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_clinics\`
            ADD CONSTRAINT \`FK_1b97548d6d7384014b4f0318299\` FOREIGN KEY (\`doctorId\`) REFERENCES \`doctors\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_clinics\`
            ADD CONSTRAINT \`FK_bc39436050f91183e5fee76f7ab\` FOREIGN KEY (\`clinicId\`) REFERENCES \`clinics\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_schedules\`
            ADD CONSTRAINT \`FK_787048b029164fe48281b90d9c5\` FOREIGN KEY (\`doctorClinicId\`) REFERENCES \`doctor_clinics\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`time_slots\`
            ADD CONSTRAINT \`FK_11985be40e2c640c056e823651e\` FOREIGN KEY (\`scheduleId\`) REFERENCES \`doctor_schedules\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`medical_records\`
            ADD CONSTRAINT \`FK_31bef5f9acc117db52116ee09be\` FOREIGN KEY (\`appointmentId\`) REFERENCES \`appointments\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`prescription_items\`
            ADD CONSTRAINT \`FK_8f604306272f41c9be46cca4360\` FOREIGN KEY (\`prescriptionId\`) REFERENCES \`prescriptions\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`prescriptions\`
            ADD CONSTRAINT \`FK_5c22ff49adf67549a85db811a72\` FOREIGN KEY (\`appointmentId\`) REFERENCES \`appointments\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`transactions\`
            ADD CONSTRAINT \`FK_721af04ac41f7598ecb59f5e66f\` FOREIGN KEY (\`paymentId\`) REFERENCES \`payments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`payments\`
            ADD CONSTRAINT \`FK_90213a20c94916e46cd2131364f\` FOREIGN KEY (\`appointmentId\`) REFERENCES \`appointments\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`appointments\`
            ADD CONSTRAINT \`FK_13c2e57cb81b44f062ba24df57d\` FOREIGN KEY (\`patientId\`) REFERENCES \`patients\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`appointments\`
            ADD CONSTRAINT \`FK_1b351bdfbd715acbd0619199676\` FOREIGN KEY (\`timeSlotId\`) REFERENCES \`time_slots\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`emails\`
            ADD CONSTRAINT \`FK_1c41bc3d329b0edc905b6409dba\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`emails\` DROP FOREIGN KEY \`FK_1c41bc3d329b0edc905b6409dba\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`appointments\` DROP FOREIGN KEY \`FK_1b351bdfbd715acbd0619199676\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`appointments\` DROP FOREIGN KEY \`FK_13c2e57cb81b44f062ba24df57d\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_90213a20c94916e46cd2131364f\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_721af04ac41f7598ecb59f5e66f\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`prescriptions\` DROP FOREIGN KEY \`FK_5c22ff49adf67549a85db811a72\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`prescription_items\` DROP FOREIGN KEY \`FK_8f604306272f41c9be46cca4360\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`medical_records\` DROP FOREIGN KEY \`FK_31bef5f9acc117db52116ee09be\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`time_slots\` DROP FOREIGN KEY \`FK_11985be40e2c640c056e823651e\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_schedules\` DROP FOREIGN KEY \`FK_787048b029164fe48281b90d9c5\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_clinics\` DROP FOREIGN KEY \`FK_bc39436050f91183e5fee76f7ab\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_clinics\` DROP FOREIGN KEY \`FK_1b97548d6d7384014b4f0318299\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`clinics\` DROP FOREIGN KEY \`FK_3117a13727ec3247fa47cc40e95\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`patients\` DROP FOREIGN KEY \`FK_2c24c3490a26d04b0d70f92057a\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctors\` DROP FOREIGN KEY \`FK_55651e05e46413d510215535edf\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_specialties\` DROP FOREIGN KEY \`FK_c1cbe7f2c990fef5101297f7a1c\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`doctor_specialties\` DROP FOREIGN KEY \`FK_303fed363a1042188c05099eb1a\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`user_roles\` DROP FOREIGN KEY \`FK_86033897c009fcca8b6505d6be2\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`user_roles\` DROP FOREIGN KEY \`FK_472b25323af01488f1f66a06b67\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_06792d0c62ce6b0203c03643cdd\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_b4599f8b8f548d35850afa2d12c\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`sessions\` DROP FOREIGN KEY \`FK_57de40bc620f456c7311aa3a1e6\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`refresh_tokens\` DROP FOREIGN KEY \`FK_b25a58a00578bd1b7a01623d2dd\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_014603cdbcd53114834ab09561\` ON \`emails\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_ffca5eab084c5b39131e62d549\` ON \`emails\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_48b2ec6a365bc56c1abde6f956\` ON \`emails\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_84be554f3e3be855fef9c588d1\` ON \`emails\`
        `);
    await queryRunner.query(`
            DROP TABLE \`emails\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_13c2e57cb81b44f062ba24df57\` ON \`appointments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_1b351bdfbd715acbd061919967\` ON \`appointments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_3007a47d97a542e63b3308a69b\` ON \`appointments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_dd8b6b57a12c3caab4d0f715a1\` ON \`appointments\`
        `);
    await queryRunner.query(`
            DROP TABLE \`appointments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`REL_90213a20c94916e46cd2131364\` ON \`payments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_90213a20c94916e46cd2131364\` ON \`payments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_32b41cdb985a296213e9a928b5\` ON \`payments\`
        `);
    await queryRunner.query(`
            DROP TABLE \`payments\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_91db7c7e49f6f55dff1040a9c3\` ON \`transactions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_721af04ac41f7598ecb59f5e66\` ON \`transactions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_da87c55b3bbbe96c6ed88ea7ee\` ON \`transactions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`transactions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`REL_5c22ff49adf67549a85db811a7\` ON \`prescriptions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_5c22ff49adf67549a85db811a7\` ON \`prescriptions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`prescriptions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_8f604306272f41c9be46cca436\` ON \`prescription_items\`
        `);
    await queryRunner.query(`
            DROP TABLE \`prescription_items\`
        `);
    await queryRunner.query(`
            DROP INDEX \`REL_31bef5f9acc117db52116ee09b\` ON \`medical_records\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_31bef5f9acc117db52116ee09b\` ON \`medical_records\`
        `);
    await queryRunner.query(`
            DROP TABLE \`medical_records\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_5e13f976cde5b0c9b8e38f84c7\` ON \`time_slots\`
        `);
    await queryRunner.query(`
            DROP TABLE \`time_slots\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_6c81286e0433bc7e58035c8c60\` ON \`doctor_schedules\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_787048b029164fe48281b90d9c\` ON \`doctor_schedules\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_870d444f78609ffa83803bdc49\` ON \`doctor_schedules\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_03b63dc5bca206aedf87549fac\` ON \`doctor_schedules\`
        `);
    await queryRunner.query(`
            DROP TABLE \`doctor_schedules\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_d2c2af287983e9a39c19441d32\` ON \`doctor_clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_1b97548d6d7384014b4f031829\` ON \`doctor_clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_bc39436050f91183e5fee76f7a\` ON \`doctor_clinics\`
        `);
    await queryRunner.query(`
            DROP TABLE \`doctor_clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_3117a13727ec3247fa47cc40e9\` ON \`clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_a2d0518524fc6a19d8e328f683\` ON \`clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_a3a497d43b80e5f34675aacef7\` ON \`clinics\`
        `);
    await queryRunner.query(`
            DROP TABLE \`clinics\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_3676155292d72c67cd4e090514\` ON \`users\`
        `);
    await queryRunner.query(`
            DROP TABLE \`users\`
        `);
    await queryRunner.query(`
            DROP INDEX \`REL_2c24c3490a26d04b0d70f92057\` ON \`patients\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_2c24c3490a26d04b0d70f92057\` ON \`patients\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_e93386dc203c19786302c2264a\` ON \`patients\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_bfa842b49716926e581e54ff2d\` ON \`patients\`
        `);
    await queryRunner.query(`
            DROP TABLE \`patients\`
        `);
    await queryRunner.query(`
            DROP INDEX \`REL_55651e05e46413d510215535ed\` ON \`doctors\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_29df412935a80f2ef27a68f7ec\` ON \`doctors\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_55651e05e46413d510215535ed\` ON \`doctors\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_bb6b34d0edf46148f12dcd0868\` ON \`doctors\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_962c40e2b4f802b8ec40a0d66e\` ON \`doctors\`
        `);
    await queryRunner.query(`
            DROP TABLE \`doctors\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_cf154381219fc07d4434b5ead3\` ON \`doctor_specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_303fed363a1042188c05099eb1\` ON \`doctor_specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_c1cbe7f2c990fef5101297f7a1\` ON \`doctor_specialties\`
        `);
    await queryRunner.query(`
            DROP TABLE \`doctor_specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_6678765a8dcfa5597a6cdf71eb\` ON \`specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_565f38f8b0417c7dbd40e42978\` ON \`specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_43c557331d12858021e87b719d\` ON \`specialties\`
        `);
    await queryRunner.query(`
            DROP TABLE \`specialties\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_472b25323af01488f1f66a06b6\` ON \`user_roles\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_86033897c009fcca8b6505d6be\` ON \`user_roles\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_88481b0c4ed9ada47e9fdd6747\` ON \`user_roles\`
        `);
    await queryRunner.query(`
            DROP TABLE \`user_roles\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_648e3f5447f725579d7d4ffdfb\` ON \`roles\`
        `);
    await queryRunner.query(`
            DROP TABLE \`roles\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_b4599f8b8f548d35850afa2d12\` ON \`role_permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_06792d0c62ce6b0203c03643cd\` ON \`role_permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_d430a02aad006d8a70f3acd7d0\` ON \`role_permissions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`role_permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_48ce552495d14eae9b187bb671\` ON \`permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_8b634526cdd01f2adba6c7ac07\` ON \`permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_1c1e0637ecf1f6401beb9a68ab\` ON \`permissions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`permissions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_64684c017501e43ff4b54e6ea1\` ON \`sessions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_9196001b8dcee41be3c82a1e20\` ON \`sessions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`sessions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_c25bc63d248ca90e8dcc1d92d0\` ON \`refresh_tokens\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_f3d36a88304869fbabacd8b6eb\` ON \`refresh_tokens\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_56b91d98f71e3d1b649ed6e9f3\` ON \`refresh_tokens\`
        `);
    await queryRunner.query(`
            DROP TABLE \`refresh_tokens\`
        `);
  }
}
