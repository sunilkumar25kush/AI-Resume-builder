import nodemailer from "nodemailer";
import { Resend } from "resend";

import { env } from "../config/env.js";

const DEFAULT_PRODUCTION_FRONTEND_URL = "https://ai-resume-builder-client-three.vercel.app";

let resendClient = null;
let cachedApiKey = "";
let smtpTransporter = null;
let cachedSmtpSignature = "";

function getResendClient() {
  const apiKey = String(env.RESEND_API_KEY || "").trim();
  if (!apiKey) return null;
  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return resendClient;
}

function resolveSmtpConfig() {
  const user = String(env.SMTP_USER || "").trim();
  const rawPass = String(env.SMTP_PASS || "").trim();
  if (!user || !rawPass) return null;

  const inferredGmailHost = /@(gmail\.com|googlemail\.com|navgurukul\.org)$/i.test(user)
    ? "smtp.gmail.com"
    : "";
  const host = String(env.SMTP_HOST || "").trim() || inferredGmailHost;
  if (!host) return null;

  const port = env.SMTP_PORT || 465;
  const secureEnv = String(env.SMTP_SECURE || "").trim().toLowerCase();
  const secure =
    secureEnv === "true" || secureEnv === "1"
      ? true
      : secureEnv === "false" || secureEnv === "0"
        ? false
        : port === 465;

  // Google App Passwords are often copied with spaces every 4 characters
  const pass = /gmail\.com$/i.test(host) ? rawPass.replace(/\s+/g, "") : rawPass;

  const explicitSmtpFrom = String(env.SMTP_FROM || "").trim();
  const generalFrom = String(env.EMAIL_FROM || "").trim();
  const canReuseEmailFrom = Boolean(generalFrom && !/onboarding@resend\.dev/i.test(generalFrom));
  const from = explicitSmtpFrom || (canReuseEmailFrom ? generalFrom : `ResumeBuddy <${user}>`);

  return { host, port, secure, user, pass, from };
}

function parseFromAddress(raw) {
  const value = String(raw || "").trim();
  const match = value.match(/^(?:([^<]+)<)?([^<>\s]+@[^<>\s]+)>?$/);
  if (!match) return null;
  return {
    name: match[1]?.trim().replace(/^"|"$/g, "") || "ResumeBuddy",
    email: match[2].trim().toLowerCase(),
  };
}

function resolveBrevoConfig() {
  const apiKey = String(env.BREVO_API_KEY || "").trim();
  if (!apiKey) return null;

  const explicitEmail = String(env.BREVO_SENDER_EMAIL || "").trim();
  const smtpUser = String(env.SMTP_USER || "").trim();
  const parsedFrom = parseFromAddress(env.EMAIL_FROM);
  const reusableFromEmail =
    parsedFrom?.email && !/onboarding@resend\.dev/i.test(parsedFrom.email) ? parsedFrom.email : "";

  const senderEmail = explicitEmail || smtpUser || reusableFromEmail;
  if (!senderEmail) return null;

  const senderName = String(env.BREVO_SENDER_NAME || "").trim() || parsedFrom?.name || "ResumeBuddy";
  return { apiKey, senderEmail, senderName };
}

function resolveWebhookConfig() {
  const url = String(env.EMAIL_WEBHOOK_URL || "").trim();
  if (!url) return null;
  const secret = String(env.EMAIL_WEBHOOK_SECRET || "").trim();
  return { url, secret };
}

function getSmtpTransporter() {
  const cfg = resolveSmtpConfig();
  if (!cfg) return null;
  const signature = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (!smtpTransporter || cachedSmtpSignature !== signature) {
    smtpTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 4_000,
      greetingTimeout: 4_000,
      socketTimeout: 10_000,
    });
    cachedSmtpSignature = signature;
  }
  return { transporter: smtpTransporter, from: cfg.from, host: cfg.host };
}

/** Resolves the public frontend origin used inside transactional emails without hardcoding localhost in production. */
export function resolveFrontendUrl() {
  const explicit = String(env.FRONTEND_URL || env.CLIENT_URL || "").trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const corsCandidates = String(env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (env.NODE_ENV === "production") {
    const prodOrigin = corsCandidates.find(
      (origin) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin),
    );
    return prodOrigin || DEFAULT_PRODUCTION_FRONTEND_URL;
  }

  return corsCandidates[0] || "http://localhost:5173";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function redactEmailForLogs(email) {
  const trimmed = String(email || "").trim().toLowerCase();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 1) return trimmed ? "***" : "unknown";
  return `${trimmed.slice(0, 2)}***${trimmed.slice(atIndex)}`;
}

export function isEmailServiceConfigured() {
  const hasWebhook = Boolean(resolveWebhookConfig());
  const hasBrevo = Boolean(resolveBrevoConfig());
  const hasSmtp = Boolean(resolveSmtpConfig());
  const hasResend = Boolean(String(env.RESEND_API_KEY || "").trim() && String(env.EMAIL_FROM || "").trim());
  return hasWebhook || hasBrevo || hasSmtp || hasResend;
}

/** Builds a responsive HTML password-reset email with ResumeBuddy branding. */
export function buildPasswordResetEmailHtml({ name, resetUrl, expiresInMinutes = 15 }) {
  const safeName = escapeHtml(name ? name.split(/\s+/)[0] : "there");
  const safeUrl = escapeHtml(resetUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your ResumeBuddy password</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;box-shadow:0 2px 8px rgba(15,23,42,0.04);">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);padding:24px 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="background-color:#4f46e5;color:#ffffff;font-weight:700;font-size:15px;width:36px;height:36px;border-radius:10px;text-align:center;vertical-align:middle;">
                    RB
                  </td>
                  <td style="padding-left:12px;">
                    <div style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:-0.01em;line-height:1.2;">ResumeBuddy</div>
                    <div style="font-size:12px;color:#cbd5e1;line-height:1.3;">AI Resume &amp; Portfolio Builder</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">
                Password Reset Request
              </h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
                Hi ${safeName},
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#3f3f46;">
                We received a request to reset the password for your ResumeBuddy account. Click the button below to choose a new password.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#18181b;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              <div style="margin:0 0 24px;padding:14px 16px;background-color:#fefce8;border:1px solid #fef08a;border-radius:10px;font-size:13px;line-height:1.5;color:#854d0e;">
                <strong>Important:</strong> This password reset link expires in <strong>${expiresInMinutes} minutes</strong> and can only be used once.
              </div>
              <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#52525b;">
                If the button above does not work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 24px;font-size:12px;line-height:1.6;word-break:break-all;color:#4f46e5;">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;">${safeUrl}</a>
              </p>
              <hr style="border:none;border-top:1px solid #e4e4e7;margin:0 0 20px;" />
              <p style="margin:0;font-size:13px;line-height:1.6;color:#71717a;">
                If you did not request a password reset, you can safely ignore this email. Your account remains secure and your password will not change.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;text-align:center;">
              Sent by ResumeBuddy · Please do not reply to this automated email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildPasswordResetEmailText({ name, resetUrl, expiresInMinutes = 15 }) {
  const safeName = name ? name.split(/\s+/)[0] : "there";
  return [
    `Hi ${safeName},`,
    "",
    "We received a request to reset the password for your ResumeBuddy account.",
    "",
    `Reset your password using this link (expires in ${expiresInMinutes} minutes):`,
    resetUrl,
    "",
    "This link can only be used once.",
    "If you did not request a password reset, you can safely ignore this email and your password will not change.",
    "",
    "- ResumeBuddy",
  ].join("\n");
}

async function sendViaWebhook({ to, name, subject, html, text, recipientMask }) {
  const webhook = resolveWebhookConfig();
  if (!webhook) return null;

  const response = await fetch(webhook.url, {
    method: "POST",
    redirect: "follow",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      ...(webhook.secret ? { secret: webhook.secret } : {}),
      to,
      name: name || "",
      senderName: String(env.BREVO_SENDER_NAME || "").trim() || "ResumeBuddy",
      subject,
      html,
      text,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const rawText = await response.text();
  let parsed = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsed = null;
  }

  const looksLikeHtmlAuthPage = !parsed && /^\s*<!doctype|<html/i.test(rawText);

  if (!response.ok || looksLikeHtmlAuthPage || (parsed && parsed.ok === false)) {
    const message = looksLikeHtmlAuthPage
      ? "Webhook returned an HTML login/permission page instead of JSON (ensure Apps Script access is set to Anyone)"
      : parsed?.error || parsed?.message || response.statusText || "Webhook delivery failed";
    console.error("[email] Webhook delivery failed", {
      recipient: recipientMask,
      statusCode: response.status,
      message,
    });
    const deliveryErr = new Error(message);
    deliveryErr.code = "EMAIL_DELIVERY_FAILED";
    deliveryErr.statusCode = response.status;
    throw deliveryErr;
  }

  console.info("[email] Password reset email sent via HTTPS webhook", {
    recipient: recipientMask,
  });

  return { id: parsed?.id || null, provider: "webhook" };
}

async function sendViaBrevo({ to, name, subject, html, text, recipientMask }) {
  const brevo = resolveBrevoConfig();
  if (!brevo) return null;

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": brevo.apiKey,
    },
    body: JSON.stringify({
      sender: { name: brevo.senderName, email: brevo.senderEmail },
      to: [{ email: to, ...(name ? { name } : {}) }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("[email] Brevo delivery failed", {
      recipient: recipientMask,
      statusCode: response.status,
      code: body?.code || null,
      message: body?.message || response.statusText || "Unknown Brevo error",
    });
    const deliveryErr = new Error(body?.message || "Failed to send password reset email via Brevo");
    deliveryErr.code = "EMAIL_DELIVERY_FAILED";
    deliveryErr.statusCode = response.status;
    throw deliveryErr;
  }

  console.info("[email] Password reset email sent via Brevo", {
    recipient: recipientMask,
    messageId: body?.messageId || null,
  });

  return { id: body?.messageId || null, provider: "brevo" };
}

async function sendViaSmtp({ to, subject, html, text, recipientMask }) {
  const smtp = getSmtpTransporter();
  if (!smtp) return null;

  const info = await smtp.transporter.sendMail({
    from: smtp.from,
    to,
    subject,
    html,
    text,
  });

  console.info("[email] Password reset email sent via SMTP", {
    recipient: recipientMask,
    host: smtp.host,
    messageId: info?.messageId || null,
  });

  return { id: info?.messageId || null, provider: "smtp" };
}

async function sendViaResend({ to, subject, html, text, recipientMask }) {
  const client = getResendClient();
  const from = String(env.EMAIL_FROM || "").trim();
  if (!client || !from) return null;

  const { data, error } = await client.emails.send({
    from,
    to: [to],
    subject,
    html,
    text,
  });

  if (error) {
    console.error("[email] Resend delivery failed", {
      recipient: recipientMask,
      statusCode: error.statusCode ?? null,
      name: error.name || "ResendError",
      message: error.message || "Unknown delivery failure",
    });
    const deliveryErr = new Error(error.message || "Failed to send password reset email");
    deliveryErr.code = "EMAIL_DELIVERY_FAILED";
    deliveryErr.statusCode = error.statusCode;
    throw deliveryErr;
  }

  console.info("[email] Password reset email sent via Resend", {
    recipient: recipientMask,
    emailId: data?.id || null,
  });

  return { id: data?.id || null, provider: "resend" };
}

/** Sends a password reset email via HTTPS webhook (e.g. Google Apps Script), Brevo HTTP API, SMTP, or Resend. */
export async function sendPasswordResetEmail({ to, name, resetUrl, expiresInMinutes = 15 }) {
  const recipientMask = redactEmailForLogs(to);
  const webhookConfigured = Boolean(resolveWebhookConfig());
  const brevoConfigured = Boolean(resolveBrevoConfig());
  const smtpConfigured = Boolean(resolveSmtpConfig());
  const resendConfigured = Boolean(getResendClient() && String(env.EMAIL_FROM || "").trim());

  if (!webhookConfigured && !brevoConfigured && !smtpConfigured && !resendConfigured) {
    console.error(
      "[email] Password reset email aborted: No email provider configured (EMAIL_WEBHOOK_URL, BREVO_API_KEY, SMTP_USER/SMTP_PASS, or RESEND_API_KEY)",
    );
    const err = new Error("Email delivery service is not configured on this server.");
    err.code = "EMAIL_NOT_CONFIGURED";
    throw err;
  }

  const subject = "Reset your ResumeBuddy password";
  const html = buildPasswordResetEmailHtml({ name, resetUrl, expiresInMinutes });
  const text = buildPasswordResetEmailText({ name, resetUrl, expiresInMinutes });

  let lastError = null;

  if (webhookConfigured) {
    try {
      const result = await sendViaWebhook({ to, name, subject, html, text, recipientMask });
      if (result) return result;
    } catch (err) {
      lastError = err;
    }
  }

  if (brevoConfigured) {
    try {
      const result = await sendViaBrevo({ to, name, subject, html, text, recipientMask });
      if (result) return result;
    } catch (err) {
      lastError = err;
    }
  }

  if (smtpConfigured) {
    try {
      const result = await sendViaSmtp({ to, subject, html, text, recipientMask });
      if (result) return result;
    } catch (err) {
      lastError = err;
      console.error("[email] SMTP delivery failed", {
        recipient: recipientMask,
        code: err?.code || null,
        responseCode: err?.responseCode ?? null,
        message: err?.message || "Unknown SMTP error",
      });
    }
  }

  if (resendConfigured) {
    try {
      const result = await sendViaResend({ to, subject, html, text, recipientMask });
      if (result) return result;
    } catch (err) {
      lastError = err;
    }
  }

  const deliveryErr = new Error(lastError?.message || "Failed to send password reset email");
  deliveryErr.code = "EMAIL_DELIVERY_FAILED";
  deliveryErr.statusCode = lastError?.statusCode;
  throw deliveryErr;
}
