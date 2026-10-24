const pool = require('../../config/db');

/**
 * Search Repository
 * Enforces Layer 6 Workspace Isolation and Layer 3 Project Access rules
 */
class SearchRepository {
  /**
   * Search projects accessible to user
   */
  static async searchProjects(workspaceId, userId, userRole, query) {
    const searchTerm = `%${query}%`;
    let sql;
    let params;

    if (userRole === 'Owner' || userRole === 'Admin') {
      sql = `
        SELECT id, name, description, color, icon, is_open_to_workspace, is_archived
        FROM projects
        WHERE workspace_id = ? 
          AND (name LIKE ? OR description LIKE ?)
        ORDER BY is_archived ASC, updated_at DESC
        LIMIT 10
      `;
      params = [workspaceId, searchTerm, searchTerm];
    } else {
      sql = `
        SELECT p.id, p.name, p.description, p.color, p.icon, p.is_open_to_workspace, p.is_archived
        FROM projects p
        LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
        WHERE p.workspace_id = ? 
          AND (p.is_open_to_workspace = TRUE OR pm.id IS NOT NULL)
          AND (p.name LIKE ? OR p.description LIKE ?)
        ORDER BY p.is_archived ASC, p.updated_at DESC
        LIMIT 10
      `;
      params = [userId, workspaceId, searchTerm, searchTerm];
    }

    const [rows] = await pool.query(sql, params);
    return rows;
  }

  /**
   * Search tasks accessible to user
   */
  static async searchTasks(workspaceId, userId, userRole, query) {
    const searchTerm = `%${query}%`;
    let sql;
    let params;

    if (userRole === 'Owner' || userRole === 'Admin') {
      sql = `
        SELECT t.id, t.project_id, t.title, t.description, t.priority, t.due_date, t.is_archived,
               p.name AS project_name, p.color AS project_color, p.icon AS project_icon,
               ps.name AS status_name, ps.color AS status_color,
               u_assignee.full_name AS assignee_name, u_assignee.avatar_url AS assignee_avatar
        FROM tasks t
        INNER JOIN projects p ON p.id = t.project_id
        INNER JOIN project_statuses ps ON ps.id = t.status_id
        LEFT JOIN users u_assignee ON u_assignee.id = t.assignee_id
        WHERE t.workspace_id = ? 
          AND t.deleted_at IS NULL
          AND (t.title LIKE ? OR t.description LIKE ?)
        ORDER BY t.updated_at DESC
        LIMIT 20
      `;
      params = [workspaceId, searchTerm, searchTerm];
    } else {
      sql = `
        SELECT t.id, t.project_id, t.title, t.description, t.priority, t.due_date, t.is_archived,
               p.name AS project_name, p.color AS project_color, p.icon AS project_icon,
               ps.name AS status_name, ps.color AS status_color,
               u_assignee.full_name AS assignee_name, u_assignee.avatar_url AS assignee_avatar
        FROM tasks t
        INNER JOIN projects p ON p.id = t.project_id
        INNER JOIN project_statuses ps ON ps.id = t.status_id
        LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
        LEFT JOIN users u_assignee ON u_assignee.id = t.assignee_id
        WHERE t.workspace_id = ? 
          AND t.deleted_at IS NULL
          AND (p.is_open_to_workspace = TRUE OR pm.id IS NOT NULL)
          AND (t.title LIKE ? OR t.description LIKE ?)
        ORDER BY t.updated_at DESC
        LIMIT 20
      `;
      params = [userId, workspaceId, searchTerm, searchTerm];
    }

    const [rows] = await pool.query(sql, params);
    return rows;
  }

  /**
   * Search people/members in the workspace
   */
  static async searchMembers(workspaceId, userRole, query) {
    const searchTerm = `%${query}%`;
    const sql = `
      SELECT wm.id, wm.workspace_id, wm.user_id, wm.role, wm.role_weight, wm.joined_at,
             u.full_name, u.email, u.avatar_url
      FROM workspace_members wm
      INNER JOIN users u ON u.id = wm.user_id
      WHERE wm.workspace_id = ?
        AND (u.full_name LIKE ? OR u.email LIKE ? OR wm.role LIKE ?)
      ORDER BY wm.role_weight DESC, u.full_name ASC
      LIMIT 10
    `;
    const [rows] = await pool.query(sql, [workspaceId, searchTerm, searchTerm, searchTerm]);
    return rows;
  }
}

module.exports = SearchRepository;
