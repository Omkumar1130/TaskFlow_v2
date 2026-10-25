const https = require('https');
const env = require('../../config/env');
const logger = require('../../utils/logger');

class BrevoProvider {
  /**
   * Internal helper: Dispatches transactional email using Brevo's v3 HTTP REST API.
   * Runs over HTTPS (Port 443), completely bypassing outbound SMTP port blocking on Render.
   */
  static async _sendViaHttp({ toEmail, toName, subject, htmlContent, textContent }) {
    const apiKey = env.BREVO?.API_KEY?.trim();
    const senderEmail = env.BREVO?.SENDER_EMAIL?.trim() || env.SMTP?.USER?.trim();
    const senderName = env.BREVO?.SENDER_NAME?.trim() || 'TaskFlow Security';

    if (!apiKey) {
      throw new Error('BREVO_API_KEY is not configured in environment variables.');
    }

    if (!senderEmail) {
      throw new Error('BREVO_SENDER_EMAIL is not configured in environment variables.');
    }

    const payload = {
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [
        {
          email: toEmail.trim(),
          ...(toName ? { name: toName.trim() } : {}),
        },
      ],
      subject,
      htmlContent,
      ...(textContent ? { textContent } : {}),
    };

    const postData = JSON.stringify(payload);

    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'api.brevo.com',
        port: 443,
        path: '/v3/smtp/email',
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': apiKey,
          'content-type': 'application/json',
          'content-length': Buffer.byteLength(postData),
        },
        timeout: 12000,
      };

      const req = https.request(options, (res) => {
        let rawBody = '';

        res.on('data', (chunk) => {
          rawBody += chunk;
        });

        res.on('end', () => {
          let parsed = {};
          try {
            parsed = rawBody ? JSON.parse(rawBody) : {};
          } catch (e) {
            parsed = { raw: rawBody };
          }

          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({
              success: true,
              statusCode: res.statusCode,
              messageId: parsed.messageId,
              data: parsed,
            });
          } else {
            const errorMsg = parsed.message || parsed.error || `Brevo HTTP Error (Status: ${res.statusCode})`;
            reject(new Error(errorMsg));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error(`Network error contacting Brevo HTTP API: ${err.message}`));
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Brevo HTTP API request timed out (12s)'));
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Sends 6-digit OTP email for password reset over Brevo HTTP API.
   * If BREVO_API_KEY is not set (e.g. in development), outputs terminal preview.
   */
  static async sendOtpEmail(toEmail, otp) {
    const apiKey = env.BREVO?.API_KEY?.trim();

    // Dev Fallback: Terminal Logger if Brevo API key is not configured yet
    if (!apiKey) {
      console.log('\n================== ✉️  TASKFLOW 6-DIGIT OTP (BREVO DEV FALLBACK) ==================');
      console.log(`To: ${toEmail}`);
      console.log(`Subject: Your TaskFlow Password Reset Code`);
      console.log(`\n\x1b[33mVerification Code: \x1b[1m\x1b[32m${otp}\x1b[0m (Valid for 10 minutes)`);
      console.log('Notice: Set BREVO_API_KEY in .env to deliver real emails via Brevo HTTPS API.');
      console.log('==================================================================================\n');
      logger.info(`[Dev OTP Console] Generated OTP for ${toEmail}: ${otp}`);
      return { sent: true, mode: 'console' };
    }

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #0f172a;">
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 10px; background-color: #4f46e5; color: #ffffff; font-size: 22px; font-weight: bold; text-align: center;">⚡</div>
          <h2 style="color: #0f172a; margin-top: 12px; margin-bottom: 4px; font-size: 20px;">TaskFlow Security</h2>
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
    `;

    console.log(`\n⏳ [Brevo HTTP] Sending 6-digit OTP to ${toEmail} via HTTPS (Port 443)...`);

    try {
      const response = await this._sendViaHttp({
        toEmail,
        subject: `${otp} is your TaskFlow verification code`,
        htmlContent,
        textContent: `Your TaskFlow verification code is ${otp}. It expires in 10 minutes.`,
      });

      logger.info(`Real OTP email sent to ${toEmail} via Brevo HTTP API. MessageId: ${response.messageId}`);
      console.log(`\n\x1b[32m✔ [Brevo HTTP Sent]\x1b[0m OTP delivered to \x1b[1m${toEmail}\x1b[0m (ID: ${response.messageId})\n`);
      return { sent: true, mode: 'brevo_http', messageId: response.messageId };
    } catch (err) {
      logger.error(`Failed to send email via Brevo HTTP API: ${err.message}`);
      console.log(`\n\x1b[31m✖ [Brevo HTTP Failed: ${err.message}]\x1b[0m`);
      console.log(`\x1b[33m👉 Fallback OTP for ${toEmail}: \x1b[1m\x1b[32m${otp}\x1b[0m (Valid for 10 minutes)\n`);
      return { sent: false, error: err.message };
    }
  }

  /**
   * Sends workspace collaboration & data sharing invitation email over Brevo HTTP API.
   * If BREVO_API_KEY is not set, outputs terminal invite link preview.
   */
  static async sendInviteEmail({ toEmail, workspaceName, inviterName, role, inviteUrl }) {
    const apiKey = env.BREVO?.API_KEY?.trim();

    // Dev Fallback: Terminal Logger if Brevo API key is not configured yet
    if (!apiKey) {
      console.log('\n================== ✉️  TASKFLOW WORKSPACE INVITE (BREVO DEV FALLBACK) ==================');
      console.log(`To: ${toEmail}`);
      console.log(`Subject: You've been invited to join ${workspaceName} on TaskFlow`);
      console.log(`Invited by: ${inviterName} (${role})`);
      console.log(`\n\x1b[33mAccept Link: \x1b[1m\x1b[32m${inviteUrl}\x1b[0m (Valid for 7 days)`);
      console.log('Notice: Set BREVO_API_KEY in .env to deliver real invite emails via Brevo HTTPS API.');
      console.log('========================================================================================\n');
      logger.info(`[Dev Invite Console] Invite for ${toEmail}: ${inviteUrl}`);
      return { sent: true, mode: 'console' };
    }

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #0f172a;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 12px; background-color: #4f46e5; color: #ffffff; font-size: 24px; font-weight: bold; text-align: center;">⚡</div>
          <h2 style="color: #0f172a; margin-top: 16px; margin-bottom: 6px; font-size: 20px;">Join ${workspaceName}</h2>
          <p style="color: #64748b; font-size: 14px; margin: 0;">You've been invited to collaborate on TaskFlow</p>
        </div>

        <div style="margin: 24px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
          <p style="margin: 0 0 10px; font-size: 14px; color: #334155;">
            <strong>${inviterName}</strong> has invited you to join the <strong>${workspaceName}</strong> workspace as a <strong>${role}</strong>.
          </p>
          <p style="margin: 0; font-size: 13px; color: #64748b;">
            Accept this invitation to start tracking projects, assigning tasks, and sharing workspace data together.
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
    `;

    console.log(`\n⏳ [Brevo HTTP] Sending workspace invite to ${toEmail} via HTTPS (Port 443)...`);

    try {
      const response = await this._sendViaHttp({
        toEmail,
        subject: `${inviterName} invited you to join "${workspaceName}" on TaskFlow`,
        htmlContent,
        textContent: `${inviterName} invited you to join ${workspaceName} on TaskFlow. Open this link to accept: ${inviteUrl}`,
      });

      logger.info(`Invite email sent to ${toEmail} via Brevo HTTP API. MessageId: ${response.messageId}`);
      console.log(`\n\x1b[32m✔ [Brevo HTTP Sent]\x1b[0m Workspace invite delivered to \x1b[1m${toEmail}\x1b[0m (ID: ${response.messageId})\n`);
      return { sent: true, mode: 'brevo_http', messageId: response.messageId };
    } catch (err) {
      logger.error(`Failed to send invite email via Brevo HTTP API: ${err.message}`);
      console.log(`\n\x1b[31m✖ [Brevo HTTP Failed: ${err.message}]\x1b[0m`);
      console.log(`\x1b[33m👉 Fallback Invite Link for ${toEmail}: \x1b[1m\x1b[32m${inviteUrl}\x1b[0m (Valid for 7 days)\n`);
      return { sent: false, error: err.message };
    }
  }

  /**
   * Generic email dispatcher for data sharing, updates, and custom notifications.
   */
  static async sendEmail({ to, subject, html, text }) {
    const toEmail = typeof to === 'string' ? to : to?.email;
    const toName = typeof to === 'object' ? to?.name : undefined;

    return await this._sendViaHttp({
      toEmail,
      toName,
      subject,
      htmlContent: html,
      textContent: text,
    });
  }
}

module.exports = BrevoProvider;
