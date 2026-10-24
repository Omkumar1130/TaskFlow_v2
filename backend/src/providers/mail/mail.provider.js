const env = require('../../config/env');
const logger = require('../../utils/logger');

class MailProvider {
  /**
   * Sends password reset email (Free Console / Terminal preview in dev, SMTP ready)
   */
  static async sendPasswordResetEmail(email, resetToken) {
    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

    // Development Mode: Beautiful Terminal Alert
    console.log('\n================== ✉️  PASSWORD RESET EMAIL (FREE DEV PREVIEW) ==================');
    console.log(`To: ${email}`);
    console.log('Subject: Reset your TaskFlow password');
    console.log('\nClick the link below to reset your password (valid for 15 minutes):');
    console.log(`\x1b[36m${resetUrl}\x1b[0m`);
    console.log('=================================================================================\n');

    logger.info(`Password reset link generated for ${email}`);

    return {
      success: true,
      previewUrl: resetUrl,
    };
  }
}

module.exports = MailProvider;
