const pool = require('../../config/db');

class ActivityRepository {
  /**
   * Strictly append-only activity logger.
   */
  async logActivity({ workspaceId, projectId = null, taskId = null, userId, action, details = null }) {
    const detailsJson = details ? JSON.stringify(details) : null;
    const [result] = await pool.query(
      `INSERT INTO activity_logs (workspace_id, project_id, task_id, user_id, action, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [workspaceId, projectId, taskId, userId, action, detailsJson]
    );
    return result.insertId;
  }

  async findByTaskId(taskId, limit = 50) {
    const [rows] = await pool.query(
      `SELECT a.*, u.full_name AS user_name, u.email AS user_email
       FROM activity_logs a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.task_id = ?
       ORDER BY a.created_at DESC
       LIMIT ?`,
      [taskId, Number(limit)]
    );
    return rows;
  }

  async findByProjectId(projectId, limit = 50) {
    const [rows] = await pool.query(
      `SELECT a.*, u.full_name AS user_name, u.email AS user_email, t.title AS task_title
       FROM activity_logs a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN tasks t ON a.task_id = t.id
       WHERE a.project_id = ?
       ORDER BY a.created_at DESC
       LIMIT ?`,
      [projectId, Number(limit)]
    );
    return rows;
  }

  async findByWorkspaceId(workspaceId, limit = 50) {
    const [rows] = await pool.query(
      `SELECT a.*, u.full_name AS user_name, u.email AS user_email, p.name AS project_name, t.title AS task_title
       FROM activity_logs a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN projects p ON a.project_id = p.id
       LEFT JOIN tasks t ON a.task_id = t.id
       WHERE a.workspace_id = ?
       ORDER BY a.created_at DESC
       LIMIT ?`,
      [workspaceId, Number(limit)]
    );
    return rows;
  }
}

module.exports = new ActivityRepository();
