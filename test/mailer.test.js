const assert = require('node:assert/strict');
const test = require('node:test');
const validate = require('../src/middlewares/validate');

test('Brevo API transport sends the message through HTTPS', async () => {
  const environmentPath = require.resolve('../src/config/environment');
  const mailerPath = require.resolve('../src/config/mailer');
  const previous = { ...process.env };
  const originalFetch = global.fetch;
  let captured;

  Object.assign(process.env, {
    MAIL_PROVIDER: 'brevo-api',
    BREVO_API_KEY: 'test-key',
    MAIL_FROM: 'AppCenar <no-reply@example.com>',
  });
  delete require.cache[environmentPath];
  delete require.cache[mailerPath];
  global.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true, status: 201, json: async () => ({ messageId: 'm1' }) };
  };

  try {
    const { getMailer } = require('../src/config/mailer');
    const info = await getMailer().sendMail({
      from: 'AppCenar <no-reply@example.com>',
      to: 'ana@example.com',
      subject: 'Hello',
      text: 'Hi',
      html: '<p>Hi</p>',
    });
    const body = JSON.parse(captured.options.body);

    assert.equal(captured.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(captured.options.headers['api-key'], 'test-key');
    assert.deepEqual(body.sender, { name: 'AppCenar', email: 'no-reply@example.com' });
    assert.deepEqual(body.to, [{ email: 'ana@example.com' }]);
    assert.equal(info.messageId, 'm1');
  } finally {
    global.fetch = originalFetch;
    process.env = previous;
    delete require.cache[environmentPath];
    delete require.cache[mailerPath];
  }
});

test('uniqueness validation errors produce 409 Conflict', () => {
  const { body } = require('express-validator');
  const request = { body: { email: 'taken@example.com' } };

  return body('email')
    .custom(() => {
      throw new Error('taken');
    })
    .withMessage(validate.conflict('Email is already registered.'))
    .run(request)
    .then(() => {
      let forwarded;
      validate(request, {}, (error) => {
        forwarded = error;
      });

      assert.equal(forwarded.statusCode ?? forwarded.status, 409);
    });
});
