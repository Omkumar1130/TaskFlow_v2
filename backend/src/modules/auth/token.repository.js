const pool = require('../../config/db');
const crypto = require('crypto');

class TokenRepository {
  /**
   * Hashes a raw refresh token using SHA-256 for secure DB storage
   */
  static hashToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  /**
   * Saves a new refresh token for a user
   */
  static async createRefreshToken({ userId, rawToken, deviceInfo = null, expiresAt }) {
    const tokenHash = this.hashToken(rawToken);
    const sql = `
      INSERT INTO refresh_tokens (user_id, token_hash, device_info, expires_at)
      VALUES (?, ?, ?, ?)
    `;
    const [result] = await pool.execute(sql, [userId, tokenHash, deviceInfo, expiresAt]);
    return result.insertId;
  }

  /**
   * Finds an active (non-revoked, non-expired) refresh token record
   */
  static async findActiveToken(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    const sql = `
      SELECT id, user_id, token_hash, expires_at, revoked_at
      FROM refresh_tokens
      WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [tokenHash]);
    return rows[0] || null;
  }

  /**
   * Revokes a specific refresh token
   */
  static async revokeToken(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    const sql = `
      UPDATE refresh_tokens
      SET revoked_at = NOW()
      WHERE token_hash = ?
    `;
    const [result] = await pool.execute(sql, [tokenHash]);
    return result.affectedRows > 0;
  }

  /**
   * Revokes all active sessions for a user (e.g. Logout from all devices or password change)
   */
  static async revokeAllUserTokens(userId) {
    const sql = `
      UPDATE refresh_tokens
      SET revoked_at = NOW()
      WHERE user_id = ? AND revoked_at IS NULL
    `;
    const [result] = await pool.execute(sql, [userId]);
    return result.affectedRows;
  }

  /**
   * Cleans up expired and revoked tokens from database
   */
  static async purgeExpiredTokens() {
    const sql = `
      DELETE FROM refresh_tokens
      WHERE expires_at <= NOW() OR revoked_at IS NOT NULL
    `;
    const [result] = await pool.execute(sql);
    return result.affectedRows;
  }
}

module.exports = TokenRepository;
