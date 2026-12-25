const nodemailer = require('nodemailer');
const env = require('../config/env');

const isConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    console.log(`[EMAIL DEV LOG] To: ${to} | Subject: ${subject}`);
    return { delivered: false, mode: 'dev-log' };
  }
  try {
    const info = await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, messageId: info.messageId, mode: 'smtp' };
  } catch (err) {
    console.error('Email send error:', err.message);
    return { delivered: false, error: err.message, mode: 'smtp-error' };
  }
}

module.exports = { sendEmail, isConfigured };
