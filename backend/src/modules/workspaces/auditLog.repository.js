const pool = require('../../config/db');

/**
 * Audit Log Repository - Strictly Append-Only
 * Conforms to Section 8 of AI_CODER_SPEC.md (No UPDATE or DELETE methods allowed)
 */
class AuditLogRepository {
  /**
   * Append an entry to audit_logs
   */
  static async log({ workspace_id, actor_id, action, entity_type, entity_id = null, details = null, ip_address = null }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO audit_logs (workspace_id, actor_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const serializedDetails = details ? JSON.stringify(details) : null;
    const [result] = await executor.query(query, [
      workspace_id,
      actor_id,
      action,
      entity_type,
      entity_id,
      serializedDetails,
      ip_address,
    ]);
    return result.insertId;
  }

  /**
   * List audit logs for a workspace with actor information
   * Strictly enforces Layer 6 repository isolation: WHERE al.workspace_id = ?
   */
  static async findByWorkspaceId(workspace_id, limit = 50, offset = 0) {
    const query = `
      SELECT al.id, al.workspace_id, al.actor_id, al.action, al.entity_type, al.entity_id,
             al.details, al.ip_address, al.created_at,
             u.full_name AS actor_name, u.email AS actor_email, u.avatar_url AS actor_avatar
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.actor_id
      WHERE al.workspace_id = ?
      ORDER BY al.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.query(query, [workspace_id, parseInt(limit, 10), parseInt(offset, 10)]);
    return rows;
  }
}

module.exports = AuditLogRepository;
