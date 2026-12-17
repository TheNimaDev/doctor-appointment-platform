import type { RolesAndPermissions, SafeUser, UserResponse, UserRoleIncludeType } from '@/types';

/**
 * Extract roles and permissions from user relations.
 */
export function getRolesAndPermissions(user: UserRoleIncludeType): RolesAndPermissions {
  const activeRoles = user.userRoles.flatMap(({ role }) => (role ? [role] : []));
  const roles = activeRoles.map(({ name }) => name);

  const permissions = [
    ...new Set(
      activeRoles.flatMap(({ rolePermissions }) =>
        rolePermissions.flatMap(({ permission }) => (permission ? [permission.name] : [])),
      ),
    ),
  ];

  return {
    roles,
    permissions,
  };
}

/**
 * Get safe user data for API response.
 */
export function getSafeUser(user: UserRoleIncludeType): UserResponse {
  return formatUserResponse(user, getRolesAndPermissions(user));
}

export function formatUserResponse(user: SafeUser, { roles, permissions }: RolesAndPermissions): UserResponse {
  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      avatarId: user.avatarId,
      roles,
      permissions,
      lastLoginAt: user.lastLoginAt,
      updatedAt: user.updatedAt,
      createdAt: user.createdAt,
      deletedAt: user.deletedAt,
    },
  };
}
