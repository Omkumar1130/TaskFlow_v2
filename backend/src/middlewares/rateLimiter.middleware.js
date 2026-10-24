const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * General authentication rate limiter for registration & password reset
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.NODE_ENV === 'development' ? 50 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again after 15 minutes.',
      },
    });
  },
});

/**
 * Account-specific Login Limiter: Max 12 failed attempts per 15 minutes per email address
 * Successful logins do NOT count against the limit (skipSuccessfulRequests: true).
 */
const emailLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 12, // exactly 12 failed trials
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    if (req.body && typeof req.body.email === 'string') {
      return `login:email:${req.body.email.toLowerCase().trim()}`;
    }
    return req.ip;
  },
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      error: {
        code: 'ACCOUNT_LOGIN_LIMIT_EXCEEDED',
        message: 'Too many failed login attempts for this account (max 12 trials). Please try again after 15 minutes or reset your password.',
      },
    });
  },
});

/**
 * OAuth Limiter: Exactly 8 requests per 20 minutes for Google & GitHub OAuth endpoints
 */
const oauthLimiter = rateLimit({
  windowMs: 20 * 60 * 1000, // 20 minutes
  max: 8, // exactly 8 requests
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      error: {
        code: 'OAUTH_RATE_LIMIT_EXCEEDED',
        message: 'Too many OAuth requests (limit: 8 per 20 minutes). Please try again later.',
      },
    });
  },
});

module.exports = {
  authLimiter,
  emailLoginLimiter,
  oauthLimiter,
};
