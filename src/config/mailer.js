const nodemailer = require('nodemailer');
const config = require('./environment');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_TIMEOUT_MS = 15000;
const SUPPORTED_PROVIDERS = new Set(['smtp', 'brevo-api']);

let transporter;

const notConfigured = (message) => {
  const error = new Error(message);
  error.code = 'EMAIL_NOT_CONFIGURED';
  return error;
};

const isMissing = (value) => !value || value.startsWith('<');

const toBrevoContact = ({ name, address }) =>
  name ? { name, email: address } : { email: address };

/*
 * Nodemailer custom transport that delivers through Brevo's HTTP API
 * (port 443). Hosting providers such as Railway block outbound SMTP on
 * trial plans, so the API keeps Nodemailer as the mailing library while
 * avoiding the SMTP ports.
 */
const createBrevoApiTransport = (apiKey) => ({
  name: 'brevo-api',
  version: '1.0.0',
  send(mail, callback) {
    mail.normalize(async (normalizeError, data) => {
      if (normalizeError) {
        callback(normalizeError);
        return;
      }

      try {
        const recipients = [].concat(data.to || []).map(toBrevoContact);
        const payload = {
          sender: toBrevoContact(data.from),
          to: recipients,
          subject: data.subject,
          htmlContent: data.html,
          textContent: data.text,
        };
        const response = await fetch(BREVO_API_URL, {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'api-key': apiKey,
            'content-type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
        });
        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
          const error = new Error(
            `Brevo API responded ${response.status}: ${
              body.message || body.code || 'unknown error'
            }`,
          );
          error.code = 'EMAIL_PROVIDER_ERROR';
          error.responseCode = response.status;
          callback(error);
          return;
        }

        callback(null, {
          envelope: {
            from: data.from.address,
            to: recipients.map((recipient) => recipient.email),
          },
          messageId: body.messageId,
          response: `Brevo API ${response.status}`,
        });
      } catch (error) {
        callback(error);
      }
    });
  },
});

const getMailer = () => {
  const { provider } = config.smtp;

  if (!SUPPORTED_PROVIDERS.has(provider)) {
    throw notConfigured(
      `Unsupported MAIL_PROVIDER "${provider}". Use smtp or brevo-api.`,
    );
  }

  const requiredValues =
    provider === 'brevo-api'
      ? [
          ['BREVO_API_KEY', config.smtp.brevoApiKey],
          ['MAIL_FROM', config.smtp.from],
        ]
      : [
          ['SMTP_HOST', config.smtp.host],
          ['SMTP_USER', config.smtp.user],
          ['SMTP_PASSWORD', config.smtp.password],
          ['MAIL_FROM', config.smtp.from],
        ];
  const missingNames = requiredValues
    .filter(([, value]) => isMissing(value))
    .map(([name]) => name);

  if (missingNames.length > 0) {
    throw notConfigured(
      `Email service is not configured. Missing: ${missingNames.join(', ')}.`,
    );
  }

  if (!transporter) {
    transporter =
      provider === 'brevo-api'
        ? nodemailer.createTransport(
            createBrevoApiTransport(config.smtp.brevoApiKey),
          )
        : nodemailer.createTransport({
            host: config.smtp.host,
            port: config.smtp.port,
            secure: config.smtp.secure,
            auth: {
              user: config.smtp.user,
              pass: config.smtp.password,
            },
          });
  }

  return transporter;
};

module.exports = {
  getMailer,
};
