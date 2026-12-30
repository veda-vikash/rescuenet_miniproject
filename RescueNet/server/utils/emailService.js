const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedMode = null;

const getTransporter = async () => {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    cachedMode = 'smtp';
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  // Fallback to Ethereal test account in development if SMTP is not configured
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    cachedMode = 'ethereal';
    return { transporter: cachedTransporter, mode: cachedMode };
  } catch {
    cachedMode = 'simulated';
    return { transporter: null, mode: cachedMode };
  }
};

/**
 * Sends an email notification via configured SMTP, or falls back to Ethereal/simulated mode.
 */
const sendEmailNotification = async ({ to, subject, text, html, senderName = 'RescueNet Relief Coordination' }) => {
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@rescuenet.org';

  try {
    const { transporter, mode } = await getTransporter();

    if (!transporter) {
      console.log(`[SIMULATED EMAIL] To: ${to} | Subject: ${subject} | Body: ${text}`);
      return { success: true, mode: 'simulated', messageId: `sim-${Date.now()}`, previewUrl: null };
    }

    const info = await transporter.sendMail({
      from: `"${senderName}" <${fromAddress}>`,
      to,
      subject,
      text,
      html:
        html ||
        `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <div style="background:#0f172a;color:#ffffff;padding:16px 24px;">
            <h2 style="margin:0;font-size:18px;">RescueNet Notification</h2>
          </div>
          <div style="padding:24px;color:#1e293b;line-height:1.6;">
            <h3 style="margin-top:0;color:#1e3a8a;">${subject}</h3>
            <p style="white-space:pre-line;">${text}</p>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
            <p style="font-size:12px;color:#64748b;margin:0;">Sent via RescueNet Disaster Response & Coordination Platform</p>
          </div>
        </div>`,
    });

    const previewUrl = mode === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) {
      console.log(`[ETHEREAL EMAIL PREVIEW] ${to}: ${previewUrl}`);
    }

    return {
      success: true,
      mode,
      messageId: info.messageId,
      previewUrl,
    };
  } catch (err) {
    console.error(`Email send failed (${to}):`, err.message);
    return {
      success: false,
      mode: 'error',
      error: err.message,
      previewUrl: null,
    };
  }
};

module.exports = { sendEmailNotification };
