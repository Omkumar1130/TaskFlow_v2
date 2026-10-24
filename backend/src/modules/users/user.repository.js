const pool = require('../../config/db');

class UserRepository {
  /**
   * Creates a new user record
   */
  static async createUser({ email, passwordHash, fullName, avatarUrl = null, timezone = 'UTC' }, connection = null) {
    const executor = connection || pool;
    const sql = `
      INSERT INTO users (email, password_hash, full_name, avatar_url, timezone)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await executor.execute(sql, [email, passwordHash, fullName, avatarUrl, timezone]);
    return result.insertId;
  }

  /**
   * Finds a user by email (includes password_hash for auth verification)
   * Supports standard exact match as well as Gmail dot-blindness (e.g. user.name@gmail.com == username@gmail.com)
   */
  static async findByEmail(email) {
    const cleanEmail = email.toLowerCase().trim();
    const sql = `
      SELECT id, email, password_hash, full_name, avatar_url, timezone, is_active, created_at, updated_at
      FROM users
      WHERE email = ?
         OR (
           (email LIKE '%@gmail.com' OR email LIKE '%@googlemail.com')
           AND (? LIKE '%@gmail.com' OR ? LIKE '%@googlemail.com')
           AND REPLACE(SUBSTRING_INDEX(email, '@', 1), '.', '') = REPLACE(SUBSTRING_INDEX(?, '@', 1), '.', '')
         )
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [cleanEmail, cleanEmail, cleanEmail, cleanEmail]);
    return rows[0] || null;
  }

  /**
   * Finds a user by ID (excludes password_hash for public profile)
   */
  static async findById(id) {
    const sql = `
      SELECT id, email, full_name, avatar_url, timezone, is_active, created_at, updated_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
  }

  /**
   * Finds a user by ID including password_hash for sensitive action verification
   */
  static async findByIdWithPassword(id) {
    const sql = `
      SELECT id, email, password_hash, full_name, avatar_url, timezone, is_active, created_at, updated_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
  }

  /**
   * Updates user profile info (name, avatar, timezone)
   */
  static async updateProfile(id, { fullName, avatarUrl, timezone }) {
    const updates = [];
    const values = [];

    if (fullName !== undefined) {
      updates.push('full_name = ?');
      values.push(fullName);
    }
    if (avatarUrl !== undefined) {
      updates.push('avatar_url = ?');
      values.push(avatarUrl);
    }
    if (timezone !== undefined) {
      updates.push('timezone = ?');
      values.push(timezone);
    }

    if (updates.length === 0) return false;

    values.push(id);
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    const [result] = await pool.execute(sql, values);
    return result.affectedRows > 0;
  }

  /**
   * Updates user password
   */
  static async updatePassword(id, passwordHash) {
    const sql = `UPDATE users SET password_hash = ? WHERE id = ?`;
    const [result] = await pool.execute(sql, [passwordHash, id]);
    return result.affectedRows > 0;
  }
}

module.exports = UserRepository;
