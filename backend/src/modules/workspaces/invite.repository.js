const pool = require('../../config/db');

/**
 * Invite Repository
 * Manages hashed tokens, 7-day expiration, and revocation
 */
class InviteRepository {
  /**
   * Create an invite record
   */
  static async create({ workspace_id, invited_by, token_hash, role = 'Member', email = null, expires_at }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO invites (workspace_id, invited_by, token_hash, role, email, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const [result] = await executor.query(query, [workspace_id, invited_by, token_hash, role, email, expires_at]);
    return result.insertId;
  }

  /**
   * Find invite by hashed token
   */
  static async findByTokenHash(token_hash) {
    const query = `
      SELECT i.*, w.name AS workspace_name, w.slug AS workspace_slug, u.full_name AS inviter_name
      FROM invites i
      INNER JOIN workspaces w ON w.id = i.workspace_id
      INNER JOIN users u ON u.id = i.invited_by
      WHERE i.token_hash = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [token_hash]);
    return rows[0] || null;
  }

  /**
   * Find all active invites for a workspace
   */
  static async findActiveByWorkspace(workspace_id) {
    const query = `
      SELECT i.id, i.workspace_id, i.role, i.email, i.expires_at, i.created_at,
             u.full_name AS inviter_name
      FROM invites i
      INNER JOIN users u ON u.id = i.invited_by
      WHERE i.workspace_id = ?
        AND i.accepted_at IS NULL
        AND i.revoked_at IS NULL
        AND i.expires_at > NOW()
      ORDER BY i.created_at DESC
    `;
    const [rows] = await pool.query(query, [workspace_id]);
    return rows;
  }

  /**
   * Find single invite by ID and workspace_id
   */
  static async findById(id, workspace_id) {
    const query = `
      SELECT * FROM invites
      WHERE id = ? AND workspace_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, workspace_id]);
    return rows[0] || null;
  }

  /**
   * Revoke an invite
   */
  static async revoke(id, workspace_id) {
    const query = `
      UPDATE invites
      SET revoked_at = NOW()
      WHERE id = ? AND workspace_id = ? AND revoked_at IS NULL
    `;
    const [result] = await pool.query(query, [id, workspace_id]);
    return result.affectedRows > 0;
  }

  /**
   * Mark invite as accepted
   */
  static async markAccepted(id, connection = null) {
    const executor = connection || pool;
    const query = `
      UPDATE invites
      SET accepted_at = NOW()
      WHERE id = ?
    `;
    const [result] = await executor.query(query, [id]);
    return result.affectedRows > 0;
  }
}

module.exports = InviteRepository;
