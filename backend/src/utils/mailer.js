import nodemailer from 'nodemailer';
import config from '../config/env.js';
import { query } from './dbHelper.js';

let cachedTransporter = null;

function hasSmtpConfig() {
  return Boolean(config.SMTP_USER && config.SMTP_PASS);
}

function hasResendConfig() {
  return Boolean(config.RESET_EMAIL_API_KEY && config.RESET_EMAIL_FROM);
}

/**
 * Kiểm tra xem hệ thống đã cấu hình ít nhất một kênh gửi email (Gmail/SMTP hoặc Resend) chưa.
 */
export function isEmailConfigured() {
  return hasSmtpConfig() || hasResendConfig();
}

function getSmtpTransporter() {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_SECURE,
    auth: {
      user: config.SMTP_USER,
      // Google App Password thường hiển thị kèm khoảng trắng, bỏ khoảng trắng để tránh lỗi xác thực.
      pass: config.SMTP_PASS.replace(/\s+/g, ''),
    },
  });
  return cachedTransporter;
}

/**
 * Gửi email qua Gmail/SMTP (ưu tiên nếu đã cấu hình) hoặc Resend API.
 */
export async function sendEmail({ to, subject, text, html }) {
  const recipients = Array.isArray(to) ? to : [to];

  if (hasSmtpConfig()) {
    const transporter = getSmtpTransporter();
    const from = config.SMTP_FROM || config.SMTP_USER;
    return transporter.sendMail({
      from,
      to: recipients.join(', '),
      subject,
      text,
      ...(html ? { html } : {}),
    });
  }

  if (hasResendConfig()) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.RESET_EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.RESET_EMAIL_FROM,
        to: recipients,
        subject,
        text,
        ...(html ? { html } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error(`Resend API error: ${response.status}`);
    }
    return response.json();
  }

  throw new Error('Chưa cấu hình dịch vụ gửi email (SMTP hoặc Resend).');
}

/**
 * Tạo liên kết tới trang frontend dựa trên APP_PUBLIC_URL (nếu đã cấu hình).
 */
export function buildAppUrl(routePath = '') {
  if (!config.APP_PUBLIC_URL) return '';
  try {
    const base = new URL(config.APP_PUBLIC_URL);
    const clean = String(routePath || '').replace(/^\/+/, '');
    return new URL(clean, base.href.endsWith('/') ? base.href : `${base.href}/`).href;
  } catch {
    return '';
  }
}

/**
 * Gửi email thông báo cho user theo userId (chạy bất đồng bộ, không làm gián đoạn luồng chính nếu lỗi).
 */
export function notifyUserByEmail({ userId, email, subject, text, path }) {
  if (!isEmailConfigured()) return;
  Promise.resolve().then(async () => {
    let targetEmail = email;
    if (!targetEmail && userId != null) {
      const row = (await query(
        "SELECT email FROM app.users WHERE id = $1 AND account_status = 'ACTIVE'",
        [userId],
      )).rows[0];
      targetEmail = row?.email;
    }
    if (!targetEmail) return;
    const link = path ? buildAppUrl(path) : '';
    const fullText = link ? `${text}\n\nXem chi tiết tại: ${link}` : text;
    await sendEmail({ to: targetEmail, subject, text: fullText });
  }).catch((err) => {
    console.error(`[Mailer] Không thể gửi email "${subject}":`, err?.message || err);
  });
}
