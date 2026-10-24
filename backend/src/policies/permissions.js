/**
 * Role-Based Access Control (RBAC) Permissions Definition
 * Conforms to Section 6 of AI_CODER_SPEC.md
 */

const ROLES = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Member',
};

const ROLE_WEIGHTS = {
  [ROLES.OWNER]: 100,
  [ROLES.ADMIN]: 50,
  [ROLES.MEMBER]: 10,
};

const PERMISSIONS = {
  // Workspace
  'workspace:view': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'member:view_emails': [ROLES.OWNER, ROLES.ADMIN],
  'workspace:edit': [ROLES.OWNER, ROLES.ADMIN],
  'workspace:delete': [ROLES.OWNER],
  'workspace:transfer': [ROLES.OWNER],
  'workspace:export': [ROLES.OWNER, ROLES.ADMIN],
  'audit:view': [ROLES.OWNER, ROLES.ADMIN],
  'workspace:leave': [ROLES.ADMIN, ROLES.MEMBER], // Owner cannot leave without transfer

  // People / Members
  'member:invite': [ROLES.OWNER, ROLES.ADMIN],
  'member:invite_admin': [ROLES.OWNER],
  'member:manage_invites': [ROLES.OWNER, ROLES.ADMIN],
  'member:change_role': [ROLES.OWNER],
  'member:remove': [ROLES.OWNER, ROLES.ADMIN],
  'member:remove_admin': [ROLES.OWNER],

  // Projects
  'project:view': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'project:create': [ROLES.OWNER, ROLES.ADMIN],
  'project:edit': [ROLES.OWNER, ROLES.ADMIN],
  'project:manage_members': [ROLES.OWNER, ROLES.ADMIN],
  'project:archive': [ROLES.OWNER, ROLES.ADMIN],
  'project:delete': [ROLES.OWNER],

  // Workflow
  'workflow:view': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'workflow:manage': [ROLES.OWNER, ROLES.ADMIN],

  // Tasks
  'task:mutate': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'subtask:mutate': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'task:archive_delete': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER], // Conditional on ownership for Member
  'task:purge': [ROLES.OWNER],
  'task:move_project': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],

  // Collaboration
  'comment:create': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'comment:edit': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER], // Own only
  'comment:delete': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER], // Any for Owner/Admin, own only for Member
  'activity:view': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],

  // Views & Dashboard
  'personal:view': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'dashboard:workspace_workload': [ROLES.OWNER, ROLES.ADMIN],
  'dashboard:project_workload': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
  'search:global': [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER],
};

/**
 * Check if a given role has a specific permission
 * @param {string} role - 'Owner' | 'Admin' | 'Member'
 * @param {string} permissionKey - e.g. 'workspace:edit'
 * @returns {boolean}
 */
const hasPermission = (role, permissionKey) => {
  const allowedRoles = PERMISSIONS[permissionKey];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role);
};

module.exports = {
  ROLES,
  ROLE_WEIGHTS,
  PERMISSIONS,
  hasPermission,
};
