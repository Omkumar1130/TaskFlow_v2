const env = require('../../config/env');
const AppError = require('../../utils/AppError');

class GoogleOAuthProvider {
  static getAuthUrl() {
    if (!env.OAUTH.GOOGLE.CLIENT_ID) {
      throw new AppError('Google OAuth is not configured. Missing GOOGLE_CLIENT_ID.', 500);
    }

    const params = new URLSearchParams({
      client_id: env.OAUTH.GOOGLE.CLIENT_ID,
      redirect_uri: env.OAUTH.GOOGLE.REDIRECT_URI,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  static async getUserProfile(code) {
    if (!env.OAUTH.GOOGLE.CLIENT_ID || !env.OAUTH.GOOGLE.CLIENT_SECRET) {
      throw new AppError('Google OAuth credentials missing in server environment.', 500);
    }

    // 1. Exchange code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.OAUTH.GOOGLE.CLIENT_ID,
        client_secret: env.OAUTH.GOOGLE.CLIENT_SECRET,
        redirect_uri: env.OAUTH.GOOGLE.REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();
    if (tokenData.error || !tokenData.access_token) {
      throw new AppError(tokenData.error_description || 'Failed to exchange code with Google', 400);
    }

    // 2. Fetch userinfo
    const userResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const userData = await userResponse.json();

    if (!userData.email) {
      throw new AppError('Could not retrieve email from Google profile.', 400);
    }

    return {
      email: userData.email,
      fullName: userData.name || userData.given_name || 'Google User',
      avatarUrl: userData.picture || null,
      provider: 'GOOGLE',
      providerId: String(userData.sub),
    };
  }
}

module.exports = GoogleOAuthProvider;
