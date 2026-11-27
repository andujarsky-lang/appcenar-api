const nodemailer = require('nodemailer');
const config = require('./environment');

let transporter;

const getMailer = () => {
  const requiredValues = [
    ['SMTP_HOST', config.smtp.host],
    ['SMTP_USER', config.smtp.user],
    ['SMTP_PASSWORD', config.smtp.password],
    ['MAIL_FROM', config.smtp.from],
  ];
  const missingNames = requiredValues
    .filter(([, value]) => !value || value.startsWith('<'))
    .map(([name]) => name);

  if (missingNames.length > 0) {
    const error = new Error(
      `Email service is not configured. Missing: ${missingNames.join(', ')}.`,
    );
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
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
