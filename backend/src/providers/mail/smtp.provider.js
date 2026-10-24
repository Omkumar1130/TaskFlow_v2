const env = require('../../config/env');
const logger = require('../../utils/logger');

let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  // Gracefully handles if npm install nodemailer is still pending
}

class SmtpProvider {
  static getTransporter() {
    if (!nodemailer || !env.SMTP.USER || !env.SMTP.PASS) {
      return null;
    }

    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true, // Direct SSL is more reliable than STARTTLS on port 587
      auth: {
        user: env.SMTP.USER.trim(),
        pass: env.SMTP.PASS.replace(/\s+/g, '').trim(),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
    });
  }

  /**
   * Sends a real 6-digit OTP email to recipient
   */
  static async sendOtpEmail(toEmail, otp) {
    const transporter = this.getTransporter();

    // Fallback: Terminal Logger if SMTP credentials are missing or nodemailer is not installed
    if (!transporter) {
      console.log('\n================== ✉️  TASKFLOW 6-DIGIT OTP ==================');
      console.log(`To: ${toEmail}`);
      console.log(`Subject: Your TaskFlow Password Reset Code`);
      console.log(`\n\x1b[33mVerification Code: \x1b[1m\x1b[32m${otp}\x1b[0m (Valid for 10 minutes)`);
      console.log('==============================================================\n');
      logger.info(`OTP generated for ${toEmail}: ${otp}`);
      return { sent: true, mode: 'console' };
    }

    // Real Gmail Delivery
    const mailOptions = {
      from: `"TaskFlow Security" <${env.SMTP.USER.trim()}>`,
      to: toEmail,
      subject: `${otp} is your TaskFlow verification code`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 10px; background-color: #4f46e5; color: #ffffff; font-size: 22px; font-weight: bold;">⚡</div>
            <h2 style="color: #0f172a; margin-top: 12px; margin-bottom: 4px;">TaskFlow Security</h2>
            <p style="color: #64748b; font-size: 14px; margin: 0;">Password Reset Verification Code</p>
          </div>
          <div style="margin: 24px 0; padding: 18px; background-color: #f8fafc; border-radius: 8px; text-align: center; border: 1px solid #e2e8f0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #4f46e5;">${otp}</span>
          </div>
          <p style="color: #475569; font-size: 14px; line-height: 1.5;">
            Please enter this 6-digit code on the reset screen. This code will expire in <strong>10 minutes</strong>.
          </p>
          <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
            If you did not request this password reset, please ignore this email or secure your account.
          </p>
        </div>
      `,
    };

    console.log(`\n⏳ [SMTP] Connecting to smtp.gmail.com to send OTP to ${toEmail}...`);

    try {
      const info = await transporter.sendMail(mailOptions);
      logger.info(`Real OTP email sent to ${toEmail} via Gmail. MessageId: ${info.messageId}`);
      console.log(`\n\x1b[32m✔ [Gmail SMTP Sent]\x1b[0m OTP delivered to \x1b[1m${toEmail}\x1b[0m (ID: ${info.messageId})\n`);
      return { sent: true, mode: 'smtp', messageId: info.messageId };
    } catch (err) {
      logger.error(`Failed to send email via Gmail SMTP: ${err.message}`);
      console.log(`\n\x1b[31m✖ [Gmail SMTP Failed: ${err.message}]\x1b[0m`);
      console.log(`\x1b[33m👉 Fallback OTP for ${toEmail}: \x1b[1m\x1b[32m${otp}\x1b[0m (Valid for 10 minutes)\n`);
      return { sent: false, error: err.message };
    }
  }

  /**
   * Sends a workspace invitation email with direct accept link
   */
  static async sendInviteEmail({ toEmail, workspaceName, inviterName, role, inviteUrl }) {
    const transporter = this.getTransporter();

    // Fallback: Terminal Logger if SMTP credentials are missing or nodemailer is not installed
    if (!transporter) {
      console.log('\n================== ✉️  TASKFLOW WORKSPACE INVITE ==================');
      console.log(`To: ${toEmail}`);
      console.log(`Subject: You've been invited to join ${workspaceName} on TaskFlow`);
      console.log(`Invited by: ${inviterName} (${role})`);
      console.log(`\n\x1b[33mAccept Link: \x1b[1m\x1b[32m${inviteUrl}\x1b[0m (Valid for 7 days)`);
      console.log('===================================================================\n');
      logger.info(`Invite generated for ${toEmail}: ${inviteUrl}`);
      return { sent: true, mode: 'console' };
    }

    const mailOptions = {
      from: `"TaskFlow" <${env.SMTP.USER.trim()}>`,
      to: toEmail,
      subject: `${inviterName} invited you to join "${workspaceName}" on TaskFlow`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #0f172a;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 12px; background-color: #4f46e5; color: #ffffff; font-size: 24px; font-weight: bold;">⚡</div>
            <h2 style="color: #0f172a; margin-top: 16px; margin-bottom: 6px; font-size: 20px;">Join ${workspaceName}</h2>
            <p style="color: #64748b; font-size: 14px; margin: 0;">You've been invited to collaborate on TaskFlow</p>
          </div>

          <div style="margin: 24px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
            <p style="margin: 0 0 10px; font-size: 14px; color: #334155;">
              <strong>${inviterName}</strong> has invited you to join the <strong>${workspaceName}</strong> workspace as a <strong>${role}</strong>.
            </p>
            <p style="margin: 0; font-size: 13px; color: #64748b;">
              Accept this invitation to start tracking projects, assigning tasks, and moving work forward together.
            </p>
          </div>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${inviteUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; background-color: #4f46e5; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);">
              Accept Invitation & Join
            </a>
          </div>

          <p style="font-size: 13px; color: #64748b; line-height: 1.5; text-align: center;">
            Or copy and paste this URL into your browser:<br/>
            <a href="${inviteUrl}" style="color: #4f46e5; word-break: break-all; font-size: 12px;">${inviteUrl}</a>
          </p>

          <p style="color: #94a3b8; font-size: 12px; margin-top: 28px; border-top: 1px solid #f1f5f9; padding-top: 16px; text-align: center;">
            This invitation link is valid for 7 days. If you weren't expecting this invitation, you can safely ignore this email.
          </p>
        </div>
      `,
    };

    console.log(`\n⏳ [SMTP] Connecting to smtp.gmail.com to send Invite to ${toEmail}...`);

    try {
      const info = await transporter.sendMail(mailOptions);
      logger.info(`Invite email sent to ${toEmail} via Gmail. MessageId: ${info.messageId}`);
      console.log(`\n\x1b[32m✔ [Gmail SMTP Sent]\x1b[0m Workspace invite delivered to \x1b[1m${toEmail}\x1b[0m (ID: ${info.messageId})\n`);
      return { sent: true, mode: 'smtp', messageId: info.messageId };
    } catch (err) {
      logger.error(`Failed to send invite email via Gmail SMTP: ${err.message}`);
      console.log(`\n\x1b[31m✖ [Gmail SMTP Failed: ${err.message}]\x1b[0m`);
      console.log(`\x1b[33m👉 Fallback Invite Link for ${toEmail}: \x1b[1m\x1b[32m${inviteUrl}\x1b[0m (Valid for 7 days)\n`);
      return { sent: false, error: err.message };
    }
  }
}

module.exports = SmtpProvider;

