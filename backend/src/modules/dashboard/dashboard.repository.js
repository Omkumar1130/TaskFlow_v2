const pool = require('../../config/db');

class DashboardRepository {
  async getMyTasksSummary(userId, workspaceId) {
    const today = new Date().toISOString().substring(0, 10);

    const [rows] = await pool.query(
      `SELECT
         COUNT(*) AS total_assigned,
         SUM(CASE WHEN t.due_date IS NOT NULL AND t.due_date < ? AND s.name != 'Done' THEN 1 ELSE 0 END) AS overdue_count,
         SUM(CASE WHEN t.due_date = ? AND s.name != 'Done' THEN 1 ELSE 0 END) AS due_today_count,
         SUM(CASE WHEN s.name = 'Done' THEN 1 ELSE 0 END) AS completed_count
       FROM tasks t
       JOIN project_statuses s ON t.status_id = s.id
       WHERE t.workspace_id = ?
         AND t.assignee_id = ?
         AND t.is_archived = FALSE
         AND t.deleted_at IS NULL`,
      [today, today, workspaceId, userId]
    );

    return {
      totalAssigned: rows[0]?.total_assigned || 0,
      overdueCount: Number(rows[0]?.overdue_count || 0),
      dueTodayCount: Number(rows[0]?.due_today_count || 0),
      completedCount: Number(rows[0]?.completed_count || 0),
    };
  }

  async getDueSoonOrOverdue(userId, workspaceId, limit = 5) {
    const today = new Date().toISOString().substring(0, 10);

    const [rows] = await pool.query(
      `SELECT
         t.id, t.title, t.priority, t.due_date,
         p.id AS project_id, p.name AS project_name,
         s.name AS status_name, s.color AS status_color
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       JOIN project_statuses s ON t.status_id = s.id
       WHERE t.workspace_id = ?
         AND (t.assignee_id = ? OR t.reporter_id = ?)
         AND t.is_archived = FALSE
         AND t.deleted_at IS NULL
         AND s.name != 'Done'
         AND t.due_date IS NOT NULL
       ORDER BY
         CASE WHEN t.due_date < ? THEN 1 ELSE 2 END,
         t.due_date ASC
       LIMIT ?`,
      [workspaceId, userId, userId, today, Number(limit)]
    );

    return rows;
  }

  async getProjectProgress(workspaceId, userId, userRole) {
    let sql = `
      SELECT
        p.id, p.name, p.color,
        COUNT(t.id) AS total_tasks,
        SUM(CASE WHEN s.name = 'Done' THEN 1 ELSE 0 END) AS completed_tasks
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id AND t.is_archived = FALSE AND t.deleted_at IS NULL
      LEFT JOIN project_statuses s ON t.status_id = s.id
      WHERE p.workspace_id = ? AND p.is_archived = FALSE
    `;
    const params = [workspaceId];

    if (userRole !== 'Owner' && userRole !== 'Admin') {
      sql += ` AND (p.is_open_to_workspace = TRUE OR p.id IN (
        SELECT project_id FROM project_members WHERE user_id = ?
      ))`;
      params.push(userId);
    }

    sql += ` GROUP BY p.id, p.name, p.color ORDER BY p.name ASC`;

    const [rows] = await pool.query(sql, params);
    return rows.map((r) => {
      const total = Number(r.total_tasks || 0);
      const completed = Number(r.completed_tasks || 0);
      return {
        id: r.id,
        name: r.name,
        color: r.color,
        totalTasks: total,
        completedTasks: completed,
        completionPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });
  }

  async getMemberWorkload(workspaceId) {
    const today = new Date().toISOString().substring(0, 10);

    const [rows] = await pool.query(
      `SELECT
         u.id AS user_id, u.full_name, u.email, wm.role,
         COUNT(t.id) AS assigned_tasks_count,
         SUM(CASE WHEN t.due_date IS NOT NULL AND t.due_date < ? AND s.name != 'Done' THEN 1 ELSE 0 END) AS overdue_count
       FROM workspace_members wm
       JOIN users u ON wm.user_id = u.id
       LEFT JOIN tasks t ON u.id = t.assignee_id AND t.workspace_id = ? AND t.is_archived = FALSE AND t.deleted_at IS NULL
       LEFT JOIN project_statuses s ON t.status_id = s.id
       WHERE wm.workspace_id = ?
       GROUP BY u.id, u.full_name, u.email, wm.role
       ORDER BY assigned_tasks_count DESC, u.full_name ASC`,
      [today, workspaceId, workspaceId]
    );

    return rows.map((r) => ({
      userId: r.user_id,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      assignedTasksCount: Number(r.assigned_tasks_count || 0),
      overdueCount: Number(r.overdue_count || 0),
    }));
  }
}

module.exports = new DashboardRepository();
