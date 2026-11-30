
import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASSWORD;

const transporter =
  smtpHost && smtpUser && smtpPassword
    ? nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPassword,
        },
      })
    : null;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

export const sendNotificationEmail = async (input: {
  to: string;
  title: string;
  message: string;
}) => {
  if (!transporter) {
    return {
      sent: false,
      reason: "SMTP is not configured",
    };
  }

  const from = process.env.SMTP_FROM;

  if (!from) {
    return {
      sent: false,
      reason: "SMTP_FROM is not configured",
    };
  }

  await transporter.sendMail({
    from,
    to: input.to,
    subject: input.title,
    text: input.message,
    html: `
      <!DOCTYPE html>
      <html>
        <body style="font-family:Arial,sans-serif;color:#222;">
          <div style="max-width:600px;margin:auto;padding:24px;">
            <h2>${escapeHtml(input.title)}</h2>
            <p>${escapeHtml(input.message)}</p>
            <hr />
            <p style="font-size:12px;color:#777;">
              You received this email because you have an account
              with our marketplace.
            </p>
          </div>
        </body>
      </html>
    `,
  });

  return { sent: true };
};
