const pool = require('../../config/db');

/**
 * Project Repository
 * Enforces Layer 6 repository isolation: WHERE workspace_id = ?
 */
class ProjectRepository {
  /**
   * Create a new project record
   */
  static async create({ workspace_id, name, description = null, color = '#4f46e5', icon = 'folder', is_open_to_workspace = false, created_by }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO projects (workspace_id, name, description, color, icon, is_open_to_workspace, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await executor.query(query, [
      workspace_id,
      name,
      description,
      color,
      icon,
      is_open_to_workspace,
      created_by,
    ]);
    return result.insertId;
  }

  /**
   * Automatically seed the 3 default statuses for a new project
   */
  static async seedDefaultStatuses(workspace_id, project_id, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO project_statuses (workspace_id, project_id, name, position, color, is_completed_status, is_default)
      VALUES 
        (?, ?, 'To Do', 0, '#64748b', FALSE, TRUE),
        (?, ?, 'In Progress', 1, '#3b82f6', FALSE, TRUE),
        (?, ?, 'Done', 2, '#10b981', TRUE, TRUE)
    `;
    await executor.query(query, [workspace_id, project_id, workspace_id, project_id, workspace_id, project_id]);
  }

  /**
   * Find project by ID within workspace
   */
  static async findById(projectId, workspaceId) {
    const query = `
      SELECT p.*, u.full_name AS creator_name,
             (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) AS task_count,
             (SELECT COUNT(*) FROM tasks t 
              INNER JOIN project_statuses ps ON ps.id = t.status_id 
              WHERE t.project_id = p.id AND ps.is_completed_status = TRUE) AS completed_task_count,
             (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) AS assigned_member_count
      FROM projects p
      INNER JOIN users u ON u.id = p.created_by
      WHERE p.id = ? AND p.workspace_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [projectId, workspaceId]);
    return rows[0] || null;
  }

  /**
   * List accessible projects for a user within a workspace
   */
  static async findAllByWorkspace(workspaceId, { userId, role, isArchived = false }) {
    let query;
    let params;

    const isOwnerOrAdmin = role === 'Owner' || role === 'Admin';

    if (isOwnerOrAdmin) {
      query = `
        SELECT p.*, u.full_name AS creator_name,
               (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) AS task_count,
               (SELECT COUNT(*) FROM tasks t 
                INNER JOIN project_statuses ps ON ps.id = t.status_id 
                WHERE t.project_id = p.id AND ps.is_completed_status = TRUE) AS completed_task_count,
               (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) AS assigned_member_count
        FROM projects p
        INNER JOIN users u ON u.id = p.created_by
        WHERE p.workspace_id = ? AND p.is_archived = ?
        ORDER BY p.created_at DESC
      `;
      params = [workspaceId, isArchived];
    } else {
      query = `
        SELECT p.*, u.full_name AS creator_name,
               (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) AS task_count,
               (SELECT COUNT(*) FROM tasks t 
                INNER JOIN project_statuses ps ON ps.id = t.status_id 
                WHERE t.project_id = p.id AND ps.is_completed_status = TRUE) AS completed_task_count,
               (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) AS assigned_member_count
        FROM projects p
        INNER JOIN users u ON u.id = p.created_by
        WHERE p.workspace_id = ? 
          AND p.is_archived = ?
          AND (p.is_open_to_workspace = TRUE OR p.id IN (SELECT project_id FROM project_members WHERE user_id = ?))
        ORDER BY p.created_at DESC
      `;
      params = [workspaceId, isArchived, userId];
    }

    const [rows] = await pool.query(query, params);
    return rows;
  }

  /**
   * Update project fields
   */
  static async update(projectId, workspaceId, fields, connection = null) {
    const executor = connection || pool;
    const allowed = ['name', 'description', 'color', 'icon', 'is_open_to_workspace'];
    const updates = [];
    const values = [];

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length === 0) return false;

    values.push(projectId, workspaceId);
    const query = `UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, values);
    return result.affectedRows > 0;
  }

  /**
   * Toggle project archive status
   */
  static async setArchiveStatus(projectId, workspaceId, isArchived, connection = null) {
    const executor = connection || pool;
    const query = `UPDATE projects SET is_archived = ? WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [isArchived, projectId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Permanently delete project
   */
  static async delete(projectId, workspaceId, connection = null) {
    const executor = connection || pool;
    const query = `DELETE FROM projects WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [projectId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Assign member to project
   */
  static async addMember(projectId, userId, connection = null) {
    const executor = connection || pool;
    const query = `INSERT IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)`;
    const [result] = await executor.query(query, [projectId, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Remove member from project
   */
  static async removeMember(projectId, userId, connection = null) {
    const executor = connection || pool;
    const query = `DELETE FROM project_members WHERE project_id = ? AND user_id = ?`;
    const [result] = await executor.query(query, [projectId, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get assigned members for a project
   */
  static async findMembers(projectId) {
    const query = `
      SELECT pm.id, pm.project_id, pm.user_id, pm.joined_at,
             u.full_name, u.email, u.avatar_url
      FROM project_members pm
      INNER JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = ?
      ORDER BY u.full_name ASC
    `;
    const [rows] = await pool.query(query, [projectId]);
    return rows;
  }

  /**
   * Get all workflow statuses for a project
   */
  static async findStatuses(projectId, workspaceId) {
    const query = `
      SELECT ps.*,
             (SELECT COUNT(*) FROM tasks WHERE status_id = ps.id) AS task_count
      FROM project_statuses ps
      WHERE ps.project_id = ? AND ps.workspace_id = ?
      ORDER BY ps.position ASC
    `;
    const [rows] = await pool.query(query, [projectId, workspaceId]);
    return rows;
  }

  /**
   * Create a custom status
   */
  static async createStatus({ workspace_id, project_id, name, color = '#64748b', position, is_completed_status = false }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO project_statuses (workspace_id, project_id, name, position, color, is_completed_status, is_default)
      VALUES (?, ?, ?, ?, ?, ?, FALSE)
    `;
    const [result] = await executor.query(query, [
      workspace_id,
      project_id,
      name,
      position,
      color,
      is_completed_status,
    ]);
    return result.insertId;
  }

  /**
   * Update status
   */
  static async updateStatus(statusId, projectId, workspaceId, { name, color, is_completed_status }, connection = null) {
    const executor = connection || pool;
    const allowed = { name, color, is_completed_status };
    const updates = [];
    const values = [];

    for (const [key, val] of Object.entries(allowed)) {
      if (val !== undefined) {
        updates.push(`${key} = ?`);
        values.push(val);
      }
    }

    if (updates.length === 0) return false;

    values.push(statusId, projectId, workspaceId);
    const query = `UPDATE project_statuses SET ${updates.join(', ')} WHERE id = ? AND project_id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, values);
    return result.affectedRows > 0;
  }

  /**
   * Delete custom status
   */
  static async deleteStatus(statusId, projectId, workspaceId, connection = null) {
    const executor = connection || pool;
    const query = `DELETE FROM project_statuses WHERE id = ? AND project_id = ? AND workspace_id = ? AND is_default = FALSE`;
    const [result] = await executor.query(query, [statusId, projectId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Reorder statuses
   */
  static async updateStatusPositions(projectId, workspaceId, statusPositions, connection = null) {
    const executor = connection || pool;
    for (const item of statusPositions) {
      await executor.query(
        `UPDATE project_statuses SET position = ? WHERE id = ? AND project_id = ? AND workspace_id = ?`,
        [item.position, item.id, projectId, workspaceId]
      );
    }
  }
}

module.exports = ProjectRepository;
