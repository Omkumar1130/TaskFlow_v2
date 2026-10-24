const pool = require('../config/db');
const AppError = require('../utils/AppError');

/**
 * Layer 3 — Gate 2: Project Access Middleware
 * Conforms to Section 4 of AI_CODER_SPEC.md
 * 
 * Rules:
 * 1. Resolves project by rawProjectId. If missing or invalid, returns 404 Not Found.
 * 2. If req.workspace is not already populated, looks up project workspace_id and checks
 *    the requesting user's workspace membership and role. If user is not in workspace, returns 404.
 * 3. Verifies project belongs to req.workspace.id. If not, returns 404 Not Found.
 * 4. If req.workspace.role is 'Owner' or 'Admin', grants access immediately.
 * 5. If 'Member', checks if project.is_open_to_workspace === true OR user is in project_members.
 *    If neither, returns 404 Not Found (private projects must remain invisible to unassigned members).
 * 6. If project.is_archived === true and request attempts any mutation other than unarchive/restore or delete,
 *    returns 409 Conflict.
 * 7. Attaches req.project to request.
 */
const requireProjectAccess = async (req, res, next) => {
  try {
    const rawProjectId = req.params.projectId || req.params.id;
    if (!rawProjectId) {
      return next(new AppError('Project ID is required.', 400, 'MISSING_PROJECT_ID'));
    }

    const projectId = parseInt(rawProjectId, 10);
    if (isNaN(projectId) || projectId <= 0) {
      return next(new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND'));
    }

    // 1. Fetch project record
    const [projectRows] = await pool.query(
      `SELECT p.*, u.full_name AS creator_name
       FROM projects p
       INNER JOIN users u ON u.id = p.created_by
       WHERE p.id = ?
       LIMIT 1`,
      [projectId]
    );

    if (!projectRows || projectRows.length === 0) {
      return next(new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND'));
    }

    const project = projectRows[0];

    // 2. Resolve or verify workspace context
    if (!req.workspace || !req.workspace.id) {
      // Direct project route (/api/v1/projects/:projectId): verify workspace membership
      const [wmRows] = await pool.query(
        `SELECT role, role_weight FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
        [project.workspace_id, req.user.id]
      );

      if (!wmRows || wmRows.length === 0) {
        // Must return 404 Not Found to prevent project enumeration across workspaces
        return next(new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND'));
      }

      req.workspace = {
        id: project.workspace_id,
        role: wmRows[0].role,
        role_weight: wmRows[0].role_weight,
      };
    } else {
      // Nested route: verify project belongs to the scoped workspace
      if (Number(project.workspace_id) !== Number(req.workspace.id)) {
        return next(new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND'));
      }
    }

    // 3. Role & Visibility Gate
    const role = req.workspace.role;
    if (role === 'Owner' || role === 'Admin') {
      // Implicit full access across all projects in workspace
    } else {
      // Member role: Check if project is open to workspace or assigned explicitly
      if (!project.is_open_to_workspace) {
        const [memberRows] = await pool.query(
          `SELECT id FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
          [projectId, req.user.id]
        );

        if (!memberRows || memberRows.length === 0) {
          // Private projects must return 404 to unassigned members
          return next(new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND'));
        }
      }
    }

    // 4. Archived Project Lock
    const isMutation = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method.toUpperCase());
    const isRestoreAction = req.path.endsWith('/restore') || req.path.endsWith('/unarchive');
    const isPermanentDelete = req.method.toUpperCase() === 'DELETE' && !req.path.includes('/members/') && !req.path.includes('/statuses/');

    // Deleting an archived project is allowed (Owner only); other mutations on archived projects are locked (409)
    if (project.is_archived && isMutation && !isRestoreAction && !isPermanentDelete) {
      return next(
        new AppError(
          'This project is archived and read-only. Restore the project to make changes.',
          409,
          'PROJECT_ARCHIVED_READ_ONLY'
        )
      );
    }

    // Attach verified project to request
    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  requireProjectAccess,
};
