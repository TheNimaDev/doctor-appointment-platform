import { EntityManager } from 'typeorm';
import { User } from '@/modules/user/entities';
import { UserService } from '@/modules/user/user.service';
import { ROLES } from '@/common';
import { UserRoleService } from '@/modules/user-role/user-role.service';
import { RoleService } from '@/modules/role/role.service';
import { UserStatus } from '@/modules/user/enums';
import { ALL_SEED_USERS } from './seed-constants';
import { UserRole } from '@/modules/user-role/entities';

export async function seedUsers(
  userService: UserService,
  roleService: RoleService,
  userRoleService: UserRoleService,
  manager: EntityManager,
): Promise<void> {
  const { role: patientRole } = await roleService.findByName({
    name: ROLES.PATIENT,
    manager,
  });

  for (const seedUser of ALL_SEED_USERS) {
    const { role: userRole, ...userData } = seedUser;

    const exists = await manager.findOne(User, {
      where: {
        email: userData.email,
      },
      withDeleted: true,
    });

    if (exists) {
      if (userRole === ROLES.SUPER_ADMIN) {
        const { role } = await roleService.findByName({
          name: ROLES.SUPER_ADMIN,
          manager,
        });

        const hasAdminRole = await manager.existsBy(UserRole, {
          userId: exists.id,
          roleId: role.id,
        });

        if (
          exists.status !== UserStatus.ACTIVE ||
          exists.deletedAt ||
          !hasAdminRole
        ) {
          throw new Error(
            `Seed Super Admin "${userData.email}" already exists without active Super Admin access.`,
          );
        }
      }

      continue;
    }

    const { user } = await userService.createUser({
      ...userData,
      status: UserStatus.ACTIVE,
      manager,
    });

    const { role } = await roleService.findByName({
      name: userRole,
      manager,
    });

    if (role.name === ROLES.SUPER_ADMIN) {
      await userRoleService.assignSuperAdmin({
        userId: user.id,
        roleId: role.id,
        manager,
      });

      continue;
    }

    await userRoleService.add({
      userId: user.id,
      roleId: patientRole.id,
      manager,
    });

    if (patientRole.id !== role.id) {
      await userRoleService.add({
        userId: user.id,
        roleId: role.id,
        manager,
      });
    }
  }

  console.log(`✅ ${ALL_SEED_USERS.length} seed users processed.`);
}
