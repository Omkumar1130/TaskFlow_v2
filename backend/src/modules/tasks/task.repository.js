const pool = require('../../config/db');

/**
 * Task Repository
 * Strictly enforces Layer 6 repository isolation: WHERE workspace_id = ?
 */
class TaskRepository {
  /**
   * Create a new task
   */
  static async create(
    { workspace_id, project_id, status_id, title, description = null, priority = 'MEDIUM', assignee_id = null, reporter_id, due_date = null, position = 0 },
    connection = null
  ) {
    const executor = connection || pool;
    const query = `
      INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, assignee_id, reporter_id, due_date, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await executor.query(query, [
      workspace_id,
      project_id,
      status_id,
      title,
      description,
      priority,
      assignee_id,
      reporter_id,
      due_date,
      position,
    ]);
    return result.insertId;
  }

  /**
   * Find task by ID with full metadata
   */
  static async findById(taskId, workspaceId) {
    const query = `
      SELECT t.*,
             p.name AS project_name, p.color AS project_color, p.icon AS project_icon, p.is_archived AS project_is_archived,
             ps.name AS status_name, ps.color AS status_color, ps.is_completed_status,
             u_assignee.full_name AS assignee_name, u_assignee.email AS assignee_email, u_assignee.avatar_url AS assignee_avatar,
             u_reporter.full_name AS reporter_name, u_reporter.email AS reporter_email,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id) AS subtask_count,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id AND is_completed = TRUE) AS completed_subtask_count
      FROM tasks t
      INNER JOIN projects p ON p.id = t.project_id
      INNER JOIN project_statuses ps ON ps.id = t.status_id
      LEFT JOIN users u_assignee ON u_assignee.id = t.assignee_id
      INNER JOIN users u_reporter ON u_reporter.id = t.reporter_id
      WHERE t.id = ? AND t.workspace_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [taskId, workspaceId]);
    if (!rows || rows.length === 0) return null;

    const task = rows[0];
    const [labelRows] = await pool.query(
      `SELECT l.id, l.name, l.color
       FROM labels l
       INNER JOIN task_labels tl ON tl.label_id = l.id
       WHERE tl.task_id = ?`,
      [taskId]
    );
    task.labels = labelRows || [];
    return task;
  }

  /**
   * Helper to attach labels to an array of tasks
   */
  static async attachLabelsToTasks(tasks) {
    if (!tasks || tasks.length === 0) return tasks;
    const taskIds = tasks.map((t) => t.id);
    const [labelRows] = await pool.query(
      `SELECT tl.task_id, l.id, l.name, l.color
       FROM labels l
       INNER JOIN task_labels tl ON tl.label_id = l.id
       WHERE tl.task_id IN (?)`,
      [taskIds]
    );

    const labelsByTaskId = {};
    for (const row of labelRows) {
      if (!labelsByTaskId[row.task_id]) {
        labelsByTaskId[row.task_id] = [];
      }
      labelsByTaskId[row.task_id].push({
        id: row.id,
        name: row.name,
        color: row.color,
      });
    }

    return tasks.map((t) => ({
      ...t,
      labels: labelsByTaskId[t.id] || [],
    }));
  }

  /**
   * Find all tasks for a project
   */
  static async findAllByProject(projectId, workspaceId, { isArchived = false, isDeleted = false, search, priority, assigneeId, statusId, labelId } = {}) {
    let query = `
      SELECT t.*,
             ps.name AS status_name, ps.color AS status_color, ps.position AS status_position, ps.is_completed_status,
             u_assignee.full_name AS assignee_name, u_assignee.email AS assignee_email, u_assignee.avatar_url AS assignee_avatar,
             u_reporter.full_name AS reporter_name,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id) AS subtask_count,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id AND is_completed = TRUE) AS completed_subtask_count
      FROM tasks t
      INNER JOIN project_statuses ps ON ps.id = t.status_id
      LEFT JOIN users u_assignee ON u_assignee.id = t.assignee_id
      INNER JOIN users u_reporter ON u_reporter.id = t.reporter_id
      WHERE t.project_id = ? AND t.workspace_id = ?
    `;

    const params = [projectId, workspaceId];

    if (isDeleted) {
      query += ` AND t.deleted_at IS NOT NULL`;
    } else {
      query += ` AND t.deleted_at IS NULL AND t.is_archived = ?`;
      params.push(Boolean(isArchived));
    }

    if (statusId) {
      query += ` AND t.status_id = ?`;
      params.push(statusId);
    }

    if (priority) {
      query += ` AND t.priority = ?`;
      params.push(priority);
    }

    if (assigneeId) {
      query += ` AND t.assignee_id = ?`;
      params.push(assigneeId);
    }

    if (labelId) {
      query += ` AND EXISTS (SELECT 1 FROM task_labels tl WHERE tl.task_id = t.id AND tl.label_id = ?)`;
      params.push(labelId);
    }

    if (search) {
      query += ` AND (t.title LIKE ? OR t.description LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY ps.position ASC, t.position ASC, t.created_at DESC`;

    const [rows] = await pool.query(query, params);
    return await this.attachLabelsToTasks(rows);
  }

  /**
   * Find tasks assigned to a specific user across all accessible projects
   */
  static async findMyTasks(userId, workspaceId) {
    const query = `
      SELECT t.*,
             p.name AS project_name, p.color AS project_color, p.icon AS project_icon,
             ps.name AS status_name, ps.color AS status_color, ps.is_completed_status,
             u_assignee.full_name AS assignee_name, u_assignee.avatar_url AS assignee_avatar,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id) AS subtask_count,
             (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id AND is_completed = TRUE) AS completed_subtask_count
      FROM tasks t
      INNER JOIN projects p ON p.id = t.project_id
      INNER JOIN project_statuses ps ON ps.id = t.status_id
      LEFT JOIN users u_assignee ON u_assignee.id = t.assignee_id
      WHERE t.workspace_id = ? 
        AND t.assignee_id = ? 
        AND t.deleted_at IS NULL 
        AND t.is_archived = FALSE
      ORDER BY 
        CASE 
          WHEN t.due_date IS NULL THEN 1 
          ELSE 0 
        END,
        t.due_date ASC, 
        t.priority DESC
    `;
    const [rows] = await pool.query(query, [workspaceId, userId]);
    return await this.attachLabelsToTasks(rows);
  }

  /**
   * Update task fields
   */
  static async update(taskId, workspaceId, fields, connection = null) {
    const executor = connection || pool;
    const allowed = ['title', 'description', 'status_id', 'priority', 'assignee_id', 'due_date', 'position'];
    const updates = [];
    const values = [];

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length === 0) return false;

    values.push(taskId, workspaceId);
    const query = `UPDATE tasks SET ${updates.join(', ')} WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, values);
    return result.affectedRows > 0;
  }

  /**
   * Update task status and position (e.g., column drop in Kanban)
   */
  static async updateStatusAndPosition(taskId, workspaceId, statusId, position, connection = null) {
    const executor = connection || pool;
    const query = `UPDATE tasks SET status_id = ?, position = ? WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [statusId, position, taskId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Batch update task positions within a column
   */
  static async reorderTasks(workspaceId, taskPositions, connection = null) {
    const executor = connection || pool;
    for (const item of taskPositions) {
      await executor.query(
        `UPDATE tasks SET position = ?, status_id = COALESCE(?, status_id) WHERE id = ? AND workspace_id = ?`,
        [item.position, item.status_id || null, item.id, workspaceId]
      );
    }
  }

  /**
   * Toggle task archive status
   */
  static async setArchiveStatus(taskId, workspaceId, isArchived, connection = null) {
    const executor = connection || pool;
    const query = `UPDATE tasks SET is_archived = ? WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [isArchived, taskId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Soft-delete task (move to trash)
   */
  static async softDelete(taskId, workspaceId, connection = null) {
    const executor = connection || pool;
    const query = `UPDATE tasks SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [taskId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Restore task from trash
   */
  static async restoreFromTrash(taskId, workspaceId, connection = null) {
    const executor = connection || pool;
    const query = `UPDATE tasks SET deleted_at = NULL WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [taskId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Permanently purge task (Owner only)
   */
  static async purge(taskId, workspaceId, connection = null) {
    const executor = connection || pool;
    const query = `DELETE FROM tasks WHERE id = ? AND workspace_id = ?`;
    const [result] = await executor.query(query, [taskId, workspaceId]);
    return result.affectedRows > 0;
  }

  /**
   * Subtasks: Find all subtasks for a task
   */
  static async findSubtasks(taskId) {
    const query = `SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC, created_at ASC`;
    const [rows] = await pool.query(query, [taskId]);
    return rows;
  }

  /**
   * Subtasks: Create new subtask
   */
  static async createSubtask(taskId, title, position = 0) {
    const query = `INSERT INTO subtasks (task_id, title, position) VALUES (?, ?, ?)`;
    const [result] = await pool.query(query, [taskId, title, position]);
    return result.insertId;
  }

  /**
   * Subtasks: Update subtask (title, completed toggle, position)
   */
  static async updateSubtask(subtaskId, taskId, { title, is_completed, position }) {
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push(`title = ?`);
      values.push(title);
    }
    if (is_completed !== undefined) {
      updates.push(`is_completed = ?`);
      values.push(is_completed);
    }
    if (position !== undefined) {
      updates.push(`position = ?`);
      values.push(position);
    }

    if (updates.length === 0) return false;

    values.push(subtaskId, taskId);
    const query = `UPDATE subtasks SET ${updates.join(', ')} WHERE id = ? AND task_id = ?`;
    const [result] = await pool.query(query, values);
    return result.affectedRows > 0;
  }

  /**
   * Subtasks: Delete subtask
   */
  static async deleteSubtask(subtaskId, taskId) {
    const query = `DELETE FROM subtasks WHERE id = ? AND task_id = ?`;
    const [result] = await pool.query(query, [subtaskId, taskId]);
    return result.affectedRows > 0;
  }

  /**
   * Labels: Update labels for a task
   */
  static async setTaskLabels(taskId, labelIds, connection = null) {
    const executor = connection || pool;
    await executor.query(`DELETE FROM task_labels WHERE task_id = ?`, [taskId]);
    if (labelIds && labelIds.length > 0) {
      const values = labelIds.map((lid) => [taskId, lid]);
      await executor.query(`INSERT INTO task_labels (task_id, label_id) VALUES ?`, [values]);
    }
  }

  /**
   * Labels: Find all labels in a workspace
   */
  static async findWorkspaceLabels(workspaceId) {
    const [rows] = await pool.query(
      `SELECT * FROM labels WHERE workspace_id = ? ORDER BY name ASC`,
      [workspaceId]
    );
    return rows;
  }

  /**
   * Labels: Create new label in workspace
   */
  static async createLabel(workspaceId, name, color = '#6366f1') {
    const [result] = await pool.query(
      `INSERT INTO labels (workspace_id, name, color) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE color = VALUES(color)`,
      [workspaceId, name, color]
    );
    return result.insertId || null;
  }
}

module.exports = TaskRepository;
