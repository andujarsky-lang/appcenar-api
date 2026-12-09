const config = require('../config/environment');
const { getMailer } = require('../config/mailer');

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      })[character],
  );

const sendActivationEmail = async ({ email, displayName, token }) => {
  const activationUrl = new URL(
    `/confirm-email?token=${encodeURIComponent(token)}`,
    config.webBaseUrl,
  ).toString();
  const safeName = escapeHtml(displayName);
  const safeUrl = escapeHtml(activationUrl);

  return getMailer().sendMail({
    from: config.smtp.from,
    to: email,
    subject: 'Activate your AppCenar account',
    text: [
      `Hello, ${displayName}!`,
      '',
      'Use this link to activate your AppCenar account:',
      activationUrl,
      '',
      `The link expires in ${config.security.activationTokenHours} hours.`,
    ].join('\n'),
    html: `
      <h2>Hello, ${safeName}!</h2>
      <p>Thank you for registering with AppCenar.</p>
      <p>
        <a href="${safeUrl}">Activate my account</a>
      </p>
      <p>This link expires in ${config.security.activationTokenHours} hours.</p>
    `,
  });
};

const sendPasswordResetEmail = async ({ email, displayName, token }) => {
  const resetUrl = new URL(
    `/reset-password?token=${encodeURIComponent(token)}`,
    config.webBaseUrl,
  ).toString();
  const safeName = escapeHtml(displayName);
  const safeUrl = escapeHtml(resetUrl);

  return getMailer().sendMail({
    from: config.smtp.from,
    to: email,
    subject: 'Reset your AppCenar password',
    text: [
      `Hello, ${displayName}!`,
      '',
      'Use this link to reset your AppCenar password:',
      resetUrl,
      '',
      `The link expires in ${config.security.resetPasswordTokenHours} hour(s).`,
    ].join('\n'),
    html: `
      <h2>Hello, ${safeName}!</h2>
      <p>We received a request to reset your AppCenar password.</p>
      <p><a href="${safeUrl}">Reset my password</a></p>
      <p>This link expires in ${config.security.resetPasswordTokenHours} hour(s).</p>
    `,
  });
};

module.exports = {
  sendActivationEmail,
  sendPasswordResetEmail,
};
