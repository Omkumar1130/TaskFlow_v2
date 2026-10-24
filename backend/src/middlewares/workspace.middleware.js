const pool = require('../config/db');
const AppError = require('../utils/AppError');

/**
 * Layer 2 — Gate 1: Workspace Membership Middleware
 * Conforms to Section 4 of AI_CODER_SPEC.md
 * 
 * Rules:
 * 1. Queries workspace_members fresh on EVERY request using (workspace_id, req.user.id).
 * 2. If not a member or workspace doesn't exist, return 404 Not Found (NEVER 403, to prevent enumeration).
 * 3. Attaches req.workspace = { id, role, weight }.
 */
const requireWorkspaceMember = async (req, res, next) => {
  try {
    const rawWorkspaceId =
      req.params.workspaceId ||
      req.params.id ||
      req.headers['x-workspace-id'] ||
      req.body.workspace_id;

    if (!rawWorkspaceId) {
      return next(new AppError('Workspace ID is required.', 400, 'MISSING_WORKSPACE_ID'));
    }

    const workspaceId = parseInt(rawWorkspaceId, 10);
    if (isNaN(workspaceId) || workspaceId <= 0) {
      // Return 404 for invalid/non-existent workspace ID to prevent enumeration
      return next(new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND'));
    }

    const userId = req.user && req.user.id;
    if (!userId) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }

    // Query workspace_members fresh on EVERY request
    const [rows] = await pool.query(
      `SELECT wm.workspace_id, wm.role, wm.role_weight, w.name AS workspace_name, w.slug AS workspace_slug
       FROM workspace_members wm
       INNER JOIN workspaces w ON w.id = wm.workspace_id
       WHERE wm.workspace_id = ? AND wm.user_id = ?
       LIMIT 1`,
      [workspaceId, userId]
    );

    if (!rows || rows.length === 0) {
      // Must return 404 Not Found (never 403) to prevent workspace ID enumeration
      return next(new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND'));
    }

    const member = rows[0];

    // Attach fresh workspace context to request
    req.workspace = {
      id: member.workspace_id,
      name: member.workspace_name,
      slug: member.workspace_slug,
      role: member.role,
      weight: member.role_weight,
    };

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  requireWorkspaceMember,
};
