const pool = require('../../config/db');

class CommentRepository {
  async createComment({ taskId, userId, content }) {
    const [result] = await pool.query(
      `INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)`,
      [taskId, userId, content]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT c.*, u.full_name AS user_name, u.email AS user_email
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  async findByTaskId(taskId) {
    const [rows] = await pool.query(
      `SELECT c.*, u.full_name AS user_name, u.email AS user_email
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.task_id = ?
       ORDER BY c.created_at ASC`,
      [taskId]
    );

    // Format soft-deleted comments appropriately
    return rows.map((comment) => {
      if (comment.deleted_at) {
        return {
          ...comment,
          is_deleted: true,
          content: comment.deleted_by_moderator
            ? '[This comment was removed by a moderator]'
            : '[This comment was deleted by its author]',
        };
      }
      return {
        ...comment,
        is_deleted: false,
      };
    });
  }

  async updateComment(id, content) {
    await pool.query(
      `UPDATE comments SET content = ? WHERE id = ? AND deleted_at IS NULL`,
      [content, id]
    );
    return this.findById(id);
  }

  async softDelete(id, { byModerator = false } = {}) {
    await pool.query(
      `UPDATE comments SET deleted_at = NOW(), deleted_by_moderator = ? WHERE id = ?`,
      [byModerator, id]
    );
    return this.findById(id);
  }
}

module.exports = new CommentRepository();
