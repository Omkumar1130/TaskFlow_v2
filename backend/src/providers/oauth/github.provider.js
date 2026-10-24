const env = require('../../config/env');
const AppError = require('../../utils/AppError');

class GitHubOAuthProvider {
  static getAuthUrl() {
    if (!env.OAUTH.GITHUB.CLIENT_ID) {
      throw new AppError('GitHub OAuth is not configured. Missing GITHUB_CLIENT_ID.', 500);
    }

    const params = new URLSearchParams({
      client_id: env.OAUTH.GITHUB.CLIENT_ID,
      redirect_uri: env.OAUTH.GITHUB.REDIRECT_URI,
      scope: 'user:email read:user',
      allow_signup: 'true',
    });

    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  static async getUserProfile(code) {
    if (!env.OAUTH.GITHUB.CLIENT_ID || !env.OAUTH.GITHUB.CLIENT_SECRET) {
      throw new AppError('GitHub OAuth credentials missing in server environment.', 500);
    }

    // 1. Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: env.OAUTH.GITHUB.CLIENT_ID,
        client_secret: env.OAUTH.GITHUB.CLIENT_SECRET,
        code,
        redirect_uri: env.OAUTH.GITHUB.REDIRECT_URI,
      }),
    });

    const tokenData = await tokenResponse.json();
    if (tokenData.error || !tokenData.access_token) {
      throw new AppError(tokenData.error_description || 'Failed to exchange authorization code with GitHub', 400);
    }

    const accessToken = tokenData.access_token;

    // 2. Fetch basic profile
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'TaskFlow-App',
      },
    });

    const userData = await userResponse.json();

    // 3. Fetch primary email (GitHub emails can be private)
    let email = userData.email;
    if (!email) {
      const emailResponse = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': 'TaskFlow-App',
        },
      });
      const emails = await emailResponse.json();
      if (Array.isArray(emails)) {
        const primary = emails.find((e) => e.primary && e.verified) || emails[0];
        if (primary) email = primary.email;
      }
    }

    if (!email) {
      throw new AppError('Could not retrieve a verified email address from your GitHub account.', 400);
    }

    return {
      email,
      fullName: userData.name || userData.login || 'GitHub User',
      avatarUrl: userData.avatar_url || null,
      provider: 'GITHUB',
      providerId: String(userData.id),
    };
  }
}

module.exports = GitHubOAuthProvider;
