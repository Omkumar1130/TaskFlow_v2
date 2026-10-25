/**
 * SmtpProvider (Deprecated - Replaced with BrevoProvider HTTP API)
 * All email calls now route through BrevoProvider over HTTPS (Port 443)
 * to prevent outbound SMTP port blocking on Render.
 */
const BrevoProvider = require('./brevo.provider');

class SmtpProvider {
  /**
   * Forwards OTP email requests to Brevo HTTP provider
   */
  static async sendOtpEmail(toEmail, otp) {
    return await BrevoProvider.sendOtpEmail(toEmail, otp);
  }

  /**
   * Forwards workspace invite email requests to Brevo HTTP provider
   */
  static async sendInviteEmail(params) {
    return await BrevoProvider.sendInviteEmail(params);
  }

  /**
   * Forwards generic email requests to Brevo HTTP provider
   */
  static async sendEmail(params) {
    return await BrevoProvider.sendEmail(params);
  }
}

module.exports = SmtpProvider;
