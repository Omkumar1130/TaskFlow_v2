const pool = require('../../config/db');

class NotificationRepository {
  async createNotification({ workspaceId, userId, actorId, type, title, message = null, link = null }) {
    const [result] = await pool.query(
      `INSERT INTO notifications (workspace_id, user_id, actor_id, type, title, message, link)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [workspaceId, userId, actorId || null, type, title, message, link]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT n.*, u.full_name AS actor_name, u.email AS actor_email
       FROM notifications n
       LEFT JOIN users u ON n.actor_id = u.id
       WHERE n.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  async findByUser(userId, { limit = 20, offset = 0, unreadOnly = false } = {}) {
    let sql = `
      SELECT n.*, u.full_name AS actor_name, u.email AS actor_email
      FROM notifications n
      LEFT JOIN users u ON n.actor_id = u.id
      WHERE n.user_id = ?
    `;
    const params = [userId];

    if (unreadOnly) {
      sql += ` AND n.is_read = FALSE`;
    }

    sql += ` ORDER BY n.created_at DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(sql, params);
    return rows;
  }

  async countUnread(userId) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = FALSE`,
      [userId]
    );
    return rows[0]?.count || 0;
  }

  async markAsRead(id, userId) {
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return this.findById(id);
  }

  async markAllAsRead(userId) {
    const [result] = await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE`,
      [userId]
    );
    return result.affectedRows;
  }

  async getPreferences(userId) {
    const [rows] = await pool.query(
      `SELECT * FROM notification_preferences WHERE user_id = ?`,
      [userId]
    );
    if (rows.length === 0) {
      // Default preferences
      return {
        user_id: userId,
        notify_mentions: true,
        notify_assignments: true,
        notify_status_changes: true,
        notify_due_dates: true,
      };
    }
    return {
      user_id: rows[0].user_id,
      notify_mentions: Boolean(rows[0].notify_mentions),
      notify_assignments: Boolean(rows[0].notify_assignments),
      notify_status_changes: Boolean(rows[0].notify_status_changes),
      notify_due_dates: Boolean(rows[0].notify_due_dates),
    };
  }

  async updatePreferences(userId, prefs) {
    await pool.query(
      `INSERT INTO notification_preferences (user_id, notify_mentions, notify_assignments, notify_status_changes, notify_due_dates)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         notify_mentions = VALUES(notify_mentions),
         notify_assignments = VALUES(notify_assignments),
         notify_status_changes = VALUES(notify_status_changes),
         notify_due_dates = VALUES(notify_due_dates)`,
      [
        userId,
        prefs.notify_mentions !== undefined ? Boolean(prefs.notify_mentions) : true,
        prefs.notify_assignments !== undefined ? Boolean(prefs.notify_assignments) : true,
        prefs.notify_status_changes !== undefined ? Boolean(prefs.notify_status_changes) : true,
        prefs.notify_due_dates !== undefined ? Boolean(prefs.notify_due_dates) : true,
      ]
    );
    return this.getPreferences(userId);
  }
}

module.exports = new NotificationRepository();
