const AuthService = require('./auth.service');
const { successResponse } = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

class AuthController {
  static register = asyncHandler(async (req, res) => {
    const { email, password, full_name, timezone } = req.body;
    const deviceInfo = req.headers['user-agent'] || 'Unknown device';

    const result = await AuthService.register({
      email,
      password,
      fullName: full_name,
      timezone,
    }, deviceInfo);

    return successResponse(res, result, 'Registration successful', 201);
  });

  static login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const deviceInfo = req.headers['user-agent'] || 'Unknown device';

    const result = await AuthService.login({
      email,
      password,
      deviceInfo,
    });

    return successResponse(res, result, 'Login successful', 200);
  });

  static refresh = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    const deviceInfo = req.headers['user-agent'] || 'Unknown device';

    const tokens = await AuthService.refreshSession(refreshToken, deviceInfo);

    return successResponse(res, tokens, 'Token refreshed successfully', 200);
  });

  static logout = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    await AuthService.logout(refreshToken);
    return successResponse(res, null, 'Logged out successfully', 200);
  });

  static logoutAll = asyncHandler(async (req, res) => {
    await AuthService.logoutAll(req.user.id);
    return successResponse(res, null, 'All sessions have been revoked', 200);
  });

  static getMe = asyncHandler(async (req, res) => {
    return successResponse(res, req.user, 'Current user profile', 200);
  });

  // ================= Password Reset Handlers =================
  static forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const result = await AuthService.forgotPassword(email);
    return successResponse(res, result, result.message, 200);
  });

  static resetPassword = asyncHandler(async (req, res) => {
    const { email, otp, password } = req.body;
    const result = await AuthService.resetPasswordWithOtp(email, otp, password);
    return successResponse(res, null, result.message, 200);
  });

  // ================= OAuth Handlers =================
  static githubLogin = asyncHandler(async (req, res) => {
    const GitHubProvider = require('../../providers/oauth/github.provider');
    const authUrl = GitHubProvider.getAuthUrl();
    res.redirect(authUrl);
  });

  static githubCallback = asyncHandler(async (req, res) => {
    const { code, error } = req.query;
    const env = require('../../config/env');

    if (error || !code) {
      return res.redirect(`${env.CLIENT_URL}/login?error=${encodeURIComponent(error || 'GitHub authentication was cancelled')}`);
    }

    const GitHubProvider = require('../../providers/oauth/github.provider');
    const profile = await GitHubProvider.getUserProfile(code);
    const deviceInfo = req.headers['user-agent'] || 'GitHub OAuth';

    const result = await AuthService.handleOAuthUser(profile, deviceInfo);

    // Redirect to frontend callback page with tokens
    const redirectUrl = `${env.CLIENT_URL}/oauth-callback?token=${result.accessToken}&refresh=${result.refreshToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`;
    return res.redirect(redirectUrl);
  });

  static googleLogin = asyncHandler(async (req, res) => {
    const GoogleProvider = require('../../providers/oauth/google.provider');
    const authUrl = GoogleProvider.getAuthUrl();
    res.redirect(authUrl);
  });

  static googleCallback = asyncHandler(async (req, res) => {
    const { code, error } = req.query;
    const env = require('../../config/env');

    if (error || !code) {
      return res.redirect(`${env.CLIENT_URL}/login?error=${encodeURIComponent(error || 'Google authentication was cancelled')}`);
    }

    const GoogleProvider = require('../../providers/oauth/google.provider');
    const profile = await GoogleProvider.getUserProfile(code);
    const deviceInfo = req.headers['user-agent'] || 'Google OAuth';

    const result = await AuthService.handleOAuthUser(profile, deviceInfo);

    const redirectUrl = `${env.CLIENT_URL}/oauth-callback?token=${result.accessToken}&refresh=${result.refreshToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`;
    return res.redirect(redirectUrl);
  });
}

module.exports = AuthController;
