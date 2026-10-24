const pool = require('../../config/db');

/**
 * Workspace Repository
 * Strictly enforces Layer 6 repository isolation
 */
class WorkspaceRepository {
  /**
   * Create workspace record
   */
  static async create({ name, slug, owner_id }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO workspaces (name, slug, owner_id)
      VALUES (?, ?, ?)
    `;
    const [result] = await executor.query(query, [name, slug, owner_id]);
    return result.insertId;
  }

  /**
   * Find workspace by ID
   */
  static async findById(id) {
    const query = `
      SELECT w.*, u.full_name AS owner_name, u.email AS owner_email
      FROM workspaces w
      INNER JOIN users u ON u.id = w.owner_id
      WHERE w.id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id]);
    return rows[0] || null;
  }

  /**
   * Find workspace by slug
   */
  static async findBySlug(slug) {
    const query = `
      SELECT * FROM workspaces WHERE slug = ? LIMIT 1
    `;
    const [rows] = await pool.query(query, [slug]);
    return rows[0] || null;
  }

  /**
   * Update workspace
   */
  static async update(id, { name, slug }, connection = null) {
    const executor = connection || pool;
    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push('name = ?');
      values.push(name);
    }
    if (slug !== undefined) {
      fields.push('slug = ?');
      values.push(slug);
    }

    if (fields.length === 0) return false;

    values.push(id);
    const query = `UPDATE workspaces SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await executor.query(query, values);
    return result.affectedRows > 0;
  }

  /**
   * Delete workspace
   */
  static async delete(id, connection = null) {
    const executor = connection || pool;
    const query = `DELETE FROM workspaces WHERE id = ?`;
    const [result] = await executor.query(query, [id]);
    return result.affectedRows > 0;
  }

  /**
   * List workspaces that a user belongs to
   */
  static async findUserWorkspaces(userId) {
    const query = `
      SELECT w.id, w.name, w.slug, w.owner_id, w.created_at, w.updated_at,
             wm.role, wm.role_weight, wm.joined_at,
             (SELECT COUNT(*) FROM workspace_members WHERE workspace_id = w.id) AS member_count,
             (SELECT COUNT(*) FROM projects WHERE workspace_id = w.id) AS project_count
      FROM workspaces w
      INNER JOIN workspace_members wm ON wm.workspace_id = w.id
      WHERE wm.user_id = ?
      ORDER BY wm.role_weight DESC, w.created_at ASC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Add member to workspace
   */
  static async addMember({ workspace_id, user_id, role = 'Member' }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO workspace_members (workspace_id, user_id, role)
      VALUES (?, ?, ?)
    `;
    const [result] = await executor.query(query, [workspace_id, user_id, role]);
    return result.insertId;
  }

  /**
   * Find specific workspace member
   */
  static async findMember(workspace_id, user_id) {
    const query = `
      SELECT wm.id, wm.workspace_id, wm.user_id, wm.role, wm.role_weight, wm.joined_at,
             u.full_name, u.email, u.avatar_url
      FROM workspace_members wm
      INNER JOIN users u ON u.id = wm.user_id
      WHERE wm.workspace_id = ? AND wm.user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [workspace_id, user_id]);
    return rows[0] || null;
  }

  /**
   * Find all members of a workspace
   */
  static async findMembers(workspace_id) {
    const query = `
      SELECT wm.id, wm.workspace_id, wm.user_id, wm.role, wm.role_weight, wm.joined_at,
             u.full_name, u.email, u.avatar_url
      FROM workspace_members wm
      INNER JOIN users u ON u.id = wm.user_id
      WHERE wm.workspace_id = ?
      ORDER BY wm.role_weight DESC, wm.joined_at ASC
    `;
    const [rows] = await pool.query(query, [workspace_id]);
    return rows;
  }

  /**
   * Find all members of a workspace with live task workload stats
   */
  static async findMembersWithStats(workspace_id) {
    const query = `
      SELECT wm.id, wm.workspace_id, wm.user_id, wm.role, wm.role_weight, wm.joined_at,
             u.full_name, u.email, u.avatar_url,
             COUNT(DISTINCT t.id) AS total_tasks,
             COUNT(DISTINCT CASE WHEN ps.is_completed_status = 1 THEN t.id END) AS completed_tasks,
             COUNT(DISTINCT CASE WHEN ps.is_completed_status = 0 OR ps.is_completed_status IS NULL THEN t.id END) AS active_tasks,
             COUNT(DISTINCT t.project_id) AS projects_count
      FROM workspace_members wm
      INNER JOIN users u ON u.id = wm.user_id
      LEFT JOIN tasks t ON t.assignee_id = wm.user_id AND t.workspace_id = wm.workspace_id AND t.deleted_at IS NULL AND t.is_archived = 0
      LEFT JOIN project_statuses ps ON ps.id = t.status_id
      WHERE wm.workspace_id = ?
      GROUP BY wm.id, wm.workspace_id, wm.user_id, wm.role, wm.role_weight, wm.joined_at, u.full_name, u.email, u.avatar_url
      ORDER BY wm.role_weight DESC, wm.joined_at ASC
    `;
    const [rows] = await pool.query(query, [workspace_id]);
    return rows;
  }

  /**
   * Update member role
   */
  static async updateMemberRole(workspace_id, user_id, role, connection = null) {
    const executor = connection || pool;
    const query = `
      UPDATE workspace_members
      SET role = ?
      WHERE workspace_id = ? AND user_id = ?
    `;
    const [result] = await executor.query(query, [role, workspace_id, user_id]);
    return result.affectedRows > 0;
  }

  /**
   * Remove member from workspace
   */
  static async removeMember(workspace_id, user_id, connection = null) {
    const executor = connection || pool;
    const query = `
      DELETE FROM workspace_members
      WHERE workspace_id = ? AND user_id = ?
    `;
    const [result] = await executor.query(query, [workspace_id, user_id]);
    return result.affectedRows > 0;
  }

  /**
   * Cascading cleanup: unassign tasks for member in this workspace
   */
  static async unassignTasksForMember(workspace_id, user_id, connection = null) {
    const executor = connection || pool;
    const query = `
      UPDATE tasks
      SET assignee_id = NULL
      WHERE assignee_id = ? AND project_id IN (
        SELECT id FROM projects WHERE workspace_id = ?
      )
    `;
    const [result] = await executor.query(query, [user_id, workspace_id]);
    return result.affectedRows;
  }

  /**
   * Create pending ownership transfer
   */
  static async createOwnershipTransfer({ workspace_id, from_user_id, to_user_id, token_hash, expires_at }, connection = null) {
    const executor = connection || pool;
    const query = `
      INSERT INTO pending_ownership_transfers (workspace_id, from_user_id, to_user_id, token_hash, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await executor.query(query, [workspace_id, from_user_id, to_user_id, token_hash, expires_at]);
    return result.insertId;
  }

  /**
   * Find active ownership transfer by token hash
   */
  static async findPendingTransferByHash(token_hash) {
    const query = `
      SELECT pot.*, w.name AS workspace_name
      FROM pending_ownership_transfers pot
      INNER JOIN workspaces w ON w.id = pot.workspace_id
      WHERE pot.token_hash = ?
        AND pot.accepted_at IS NULL
        AND pot.declined_at IS NULL
        AND pot.expires_at > NOW()
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [token_hash]);
    return rows[0] || null;
  }

  /**
   * Execute atomic ownership transfer:
   * 1. Demote old owner to Admin
   * 2. Promote target user to Owner
   * 3. Update workspace owner_id
   * 4. Mark pending transfer accepted
   */
  static async executeOwnershipTransfer({ workspace_id, from_user_id, to_user_id, transfer_id }, connection) {
    // 1. Demote old owner to Admin
    await connection.query(
      `UPDATE workspace_members SET role = 'Admin' WHERE workspace_id = ? AND user_id = ?`,
      [workspace_id, from_user_id]
    );

    // 2. Promote new owner to Owner
    await connection.query(
      `UPDATE workspace_members SET role = 'Owner' WHERE workspace_id = ? AND user_id = ?`,
      [workspace_id, to_user_id]
    );

    // 3. Update workspace owner_id
    await connection.query(
      `UPDATE workspaces SET owner_id = ? WHERE id = ?`,
      [to_user_id, workspace_id]
    );

    // 4. Mark transfer accepted
    if (transfer_id) {
      await connection.query(
        `UPDATE pending_ownership_transfers SET accepted_at = NOW() WHERE id = ?`,
        [transfer_id]
      );
    }
  }
}

module.exports = WorkspaceRepository;
