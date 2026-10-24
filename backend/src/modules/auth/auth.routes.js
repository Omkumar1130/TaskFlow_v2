const express = require('express');
const AuthController = require('./auth.controller');
const { registerValidator, loginValidator, refreshValidator, forgotPasswordValidator, resetPasswordValidator } = require('./auth.validator');
const validate = require('../../middlewares/validate.middleware');
const authenticate = require('../../middlewares/auth.middleware');
const { authLimiter, emailLoginLimiter, oauthLimiter } = require('../../middlewares/rateLimiter.middleware');

const router = express.Router();

// Public routes with brute-force rate limiter
router.post('/register', authLimiter, registerValidator, validate, AuthController.register);
router.post('/login', emailLoginLimiter, loginValidator, validate, AuthController.login);
router.post('/refresh', refreshValidator, validate, AuthController.refresh);
router.post('/logout', AuthController.logout);

// Password Reset Endpoints
router.post('/forgot-password', authLimiter, forgotPasswordValidator, validate, AuthController.forgotPassword);
router.post('/reset-password', authLimiter, resetPasswordValidator, validate, AuthController.resetPassword);

// OAuth Endpoints (Protected by 8 requests per 20 minutes limiter)
router.get('/github', oauthLimiter, AuthController.githubLogin);
router.get('/github/callback', oauthLimiter, AuthController.githubCallback);
router.get('/google', oauthLimiter, AuthController.googleLogin);
router.get('/google/callback', oauthLimiter, AuthController.googleCallback);

// Protected routes (JWT access token required)
router.get('/me', authenticate, AuthController.getMe);
router.post('/logout-all', authenticate, AuthController.logoutAll);

module.exports = router;
