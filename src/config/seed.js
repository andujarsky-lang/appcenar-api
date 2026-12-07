require('./environment');

const required = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required seed variable: ${name}`);
  }

  return value;
};

const validatePassword = (name, value) => {
  if (value.startsWith('<') && value.endsWith('>')) {
    throw new Error(`${name} still contains an example placeholder.`);
  }

  if (value.length < 12) {
    throw new Error(`${name} must contain at least 12 characters.`);
  }

  return value;
};

const getSeedConfig = ({ withDemo = false } = {}) => {
  const rounds = Number(process.env.BCRYPT_ROUNDS || 12);

  if (!Number.isInteger(rounds) || rounds < 10 || rounds > 14) {
    throw new Error('BCRYPT_ROUNDS must be an integer between 10 and 14.');
  }

  const config = {
    bcryptRounds: rounds,
    defaultAdmin: {
      firstName: required('DEFAULT_ADMIN_FIRST_NAME'),
      lastName: required('DEFAULT_ADMIN_LAST_NAME'),
      userName: required('DEFAULT_ADMIN_USERNAME').toLowerCase(),
      email: required('DEFAULT_ADMIN_EMAIL').toLowerCase(),
      phone: required('DEFAULT_ADMIN_PHONE'),
      identityCard: process.env.DEFAULT_ADMIN_IDENTITY_CARD?.trim() || null,
      password: validatePassword(
        'DEFAULT_ADMIN_PASSWORD',
        required('DEFAULT_ADMIN_PASSWORD'),
      ),
    },
  };

  if (withDemo) {
    config.demoUserPassword = validatePassword(
      'DEMO_USER_PASSWORD',
      required('DEMO_USER_PASSWORD'),
    );
  }

  return config;
};

module.exports = {
  getSeedConfig,
};
