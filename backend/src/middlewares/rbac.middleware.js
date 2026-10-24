const AppError = require('../utils/AppError');
const { hasPermission } = require('../policies/permissions');

/**
 * Layer 4 — RBAC Permission Middleware
 * Conforms to Section 4 & 6 of AI_CODER_SPEC.md
 * 
 * @param {string} permissionKey - e.g. 'workspace:edit', 'member:invite'
 */
const requirePermission = (permissionKey) => {
  return (req, res, next) => {
    if (!req.workspace || !req.workspace.role) {
      return next(
        new AppError('Workspace context missing. Ensure requireWorkspaceMember runs before requirePermission.', 500, 'INTERNAL_SERVER_ERROR')
      );
    }

    const { role } = req.workspace;

    if (!hasPermission(role, permissionKey)) {
      return next(
        new AppError(
          `Permission denied: role '${role}' cannot perform '${permissionKey}'.`,
          403,
          'FORBIDDEN_INSUFFICIENT_PERMISSIONS'
        )
      );
    }

    next();
  };
};

module.exports = {
  requirePermission,
};
