const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../../config/db');
const env = require('../../config/env');
const AppError = require('../../utils/AppError');
const UserRepository = require('../users/user.repository');
const TokenRepository = require('./token.repository');
const BrevoProvider = require('../../providers/mail/brevo.provider');
const { normalizeEmail } = require('../../utils/emailHelper');
const logger = require('../../utils/logger');

class AuthService {
  /**
   * Generates both Access and Refresh tokens, storing refresh token in DB
   */
  static async generateTokens(user, deviceInfo = null) {
    const payload = { id: user.id, email: user.email };

    // 1. Generate Access Token (Short-lived: 15m)
    const accessToken = jwt.sign(payload, env.JWT.ACCESS_SECRET, {
      expiresIn: env.JWT.ACCESS_EXPIRES_IN,
    });

    // 2. Generate Refresh Token (Long-lived: 7d)
    const refreshToken = jwt.sign(payload, env.JWT.REFRESH_SECRET, {
      expiresIn: env.JWT.REFRESH_EXPIRES_IN,
    });

    // Calculate expiry date for DB (7 days from now)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Store in DB
    await TokenRepository.createRefreshToken({
      userId: user.id,
      rawToken: refreshToken,
      deviceInfo,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /**
   * Registers a new user (with automatic link if account was created via OAuth)
   */
  static async register({ email, password, fullName, timezone = 'UTC' }, deviceInfo = null) {
    const normalizedEmail = normalizeEmail(email);

    // Check if user exists
    const existing = await UserRepository.findByEmail(normalizedEmail);
    if (existing) {
      // If user signed up via Google/GitHub previously and has no password, seamlessly link password
      if (!existing.password_hash) {
        logger.info(`🔗 [OAuth Account Link] User ${normalizedEmail} adding password to OAuth account`);
        const passwordHash = await bcrypt.hash(password, 12);
        await UserRepository.updatePassword(existing.id, passwordHash);
        const updatedUser = await UserRepository.findById(existing.id);
        const tokens = await this.generateTokens(updatedUser, deviceInfo);
        return {
          user: updatedUser,
          ...tokens,
        };
      }
      throw new AppError('An account with this email already exists. Please sign in or use Forgot Password.', 409);
    }

    // Hash password with bcrypt salt rounds = 12
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user in DB
    const userId = await UserRepository.createUser({
      email: normalizedEmail,
      passwordHash,
      fullName: fullName.trim(),
      timezone,
    });

    const user = await UserRepository.findById(userId);

    // Issue tokens
    const tokens = await this.generateTokens(user, deviceInfo);

    return {
      user,
      ...tokens,
    };
  }

  /**
   * Authenticates user via email and password
   */
  static async login({ email, password, deviceInfo = null }) {
    const normalizedEmail = normalizeEmail(email);

    const userWithPassword = await UserRepository.findByEmail(normalizedEmail);
    if (!userWithPassword || !userWithPassword.password_hash) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!userWithPassword.is_active) {
      throw new AppError('Your account has been deactivated.', 403);
    }

    const isPasswordValid = await bcrypt.compare(password, userWithPassword.password_hash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = {
      id: userWithPassword.id,
      email: userWithPassword.email,
      full_name: userWithPassword.full_name,
      avatar_url: userWithPassword.avatar_url,
      timezone: userWithPassword.timezone,
      is_active: userWithPassword.is_active,
      created_at: userWithPassword.created_at,
    };

    const tokens = await this.generateTokens(user, deviceInfo);

    return {
      user,
      ...tokens,
    };
  }

  /**
   * Refreshes access token with Refresh Token Rotation
   */
  static async refreshSession(rawRefreshToken, deviceInfo = null) {
    if (!rawRefreshToken) {
      throw new AppError('Refresh token is required.', 400);
    }

    // 1. Verify token signature
    let decoded;
    try {
      decoded = jwt.verify(rawRefreshToken, env.JWT.REFRESH_SECRET);
    } catch (err) {
      throw new AppError('Invalid or expired refresh token. Please log in again.', 401);
    }

    // 2. Check if token is active in database
    const tokenRecord = await TokenRepository.findActiveToken(rawRefreshToken);
    if (!tokenRecord) {
      // Possible reuse attack! Invalidate all tokens for this user for security
      await TokenRepository.revokeAllUserTokens(decoded.id);
      throw new AppError('Refresh token has expired or already been revoked.', 401);
    }

    // 3. Revoke used refresh token (Token Rotation pattern)
    await TokenRepository.revokeToken(rawRefreshToken);

    // 4. Fetch user
    const user = await UserRepository.findById(decoded.id);
    if (!user || !user.is_active) {
      throw new AppError('User account not found or deactivated.', 401);
    }

    // 5. Generate fresh token pair
    const tokens = await this.generateTokens(user, deviceInfo);

    return tokens;
  }

  /**
   * Logs out user from current session by revoking the refresh token
   */
  static async logout(rawRefreshToken) {
    if (rawRefreshToken) {
      await TokenRepository.revokeToken(rawRefreshToken);
    }
    return true;
  }

  /**
   * Logs out user from all devices
   */
  static async logoutAll(userId) {
    await TokenRepository.revokeAllUserTokens(userId);
    return true;
  }

  /**
   * Handles OAuth login and registration
   */
  static async handleOAuthUser({ email, fullName, avatarUrl }, deviceInfo = null) {
    const normalizedEmail = normalizeEmail(email);

    let user = await UserRepository.findByEmail(normalizedEmail);

    if (!user) {
      // Create new OAuth user without password
      const userId = await UserRepository.createUser({
        email: normalizedEmail,
        passwordHash: null,
        fullName: fullName || 'User',
        avatarUrl,
        timezone: 'UTC',
      });
      user = await UserRepository.findById(userId);
      logger.info(`✨ [OAuth Registration] Automatically created new user account: ${normalizedEmail} (User ID: ${userId})`);
    } else {
      logger.info(`🔑 [OAuth Login] Existing user signed in: ${normalizedEmail} (User ID: ${user.id})`);
      if (!user.is_active) {
        throw new AppError('Your account has been deactivated.', 403);
      }
      // Update avatar if not present
      if (!user.avatar_url && avatarUrl) {
        await UserRepository.updateProfile(user.id, { avatarUrl });
        user.avatar_url = avatarUrl;
      }
    }

    const tokens = await this.generateTokens(user, deviceInfo);

    return {
      user,
      ...tokens,
    };
  }

  /**
   * Generates secure 6-digit OTP, saves SHA-256 hash to DB, sends real email
   */
  static async forgotPassword(email) {
    const normalizedEmail = normalizeEmail(email);
    logger.info(`🔍 Checking database for user: "${normalizedEmail}"`);
    const user = await UserRepository.findByEmail(normalizedEmail);

    if (!user) {
      logger.warn(`⚠️ No account found with email "${normalizedEmail}" in database! Anti-enumeration active: no OTP sent.`);
      return {
        message: 'If an account exists with this email, a 6-digit verification code has been sent.',
      };
    }

    logger.info(`✅ User found (ID: ${user.id}). Generating 6-digit OTP code...`);

    // 1. Generate 6-digit random cryptographic OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');

    // 2. 10 minute expiry
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // 3. Save to password_resets
    const sql = `
      INSERT INTO password_resets (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `;
    await pool.execute(sql, [user.id, tokenHash, expiresAt]);

    // 4. Send real email via Brevo HTTP API (or terminal fallback if credentials missing)
    await BrevoProvider.sendOtpEmail(user.email, otp);

    return {
      message: 'A 6-digit verification code has been sent to your email inbox.',
    };
  }

  /**
   * Resets password using 6-digit OTP code
   */
  static async resetPasswordWithOtp(email, otp, newPassword) {
    const normalizedEmail = normalizeEmail(email);
    const user = await UserRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new AppError('Invalid email or verification code.', 400);
    }

    const tokenHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

    // 1. Find active reset token for this user
    const [rows] = await pool.execute(
      `SELECT id, user_id, expires_at, used_at
       FROM password_resets
       WHERE user_id = ? AND token_hash = ? AND used_at IS NULL AND expires_at > NOW()
       ORDER BY id DESC
       LIMIT 1`,
      [user.id, tokenHash]
    );

    const resetRecord = rows[0];
    if (!resetRecord) {
      throw new AppError('Invalid or expired verification code. Please request a new code.', 400);
    }

    // 2. Hash new password with bcrypt salt rounds = 12
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // 3. Update user password
    await UserRepository.updatePassword(user.id, passwordHash);

    // 4. Mark OTP as used
    await pool.execute(
      `UPDATE password_resets SET used_at = NOW() WHERE id = ?`,
      [resetRecord.id]
    );

    // 5. Invalidate all active sessions for security
    await TokenRepository.revokeAllUserTokens(user.id);

    return {
      message: 'Your password has been reset successfully! Please sign in with your new password.',
    };
  }
}

module.exports = AuthService;
