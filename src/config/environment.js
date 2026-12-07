const path = require('node:path');
const dotenv = require('dotenv');

const supportedEnvironments = new Set(['development', 'qa', 'test']);
const environment = process.env.NODE_ENV || 'development';

if (!supportedEnvironments.has(environment)) {
  throw new Error(`Unsupported NODE_ENV "${environment}".`);
}

dotenv.config({
  path: [
    path.resolve(process.cwd(), `.env.${environment}`),
    path.resolve(process.cwd(), '.env'),
  ],
  quiet: true,
});

const required = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const optional = (name, fallback = '') =>
  process.env[name]?.trim() || fallback;

const integer = (name, fallback, { min, max }) => {
  const rawValue = optional(name, String(fallback));
  const value = Number(rawValue);

  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(
      `${name} must be an integer between ${min} and ${max}.`,
    );
  }

  return value;
};

const boolean = (name, fallback) => {
  const rawValue = optional(name, String(fallback)).toLowerCase();

  if (!['true', 'false'].includes(rawValue)) {
    throw new Error(`${name} must be true or false.`);
  }

  return rawValue === 'true';
};

const port = integer('PORT', 3000, { min: 1, max: 65535 });
const apiBaseUrl = optional('API_BASE_URL', `http://localhost:${port}`).replace(
  /\/+$/,
  '',
);
const webBaseUrl = optional(
  'WEB_BASE_URL',
  'http://localhost:5173',
).replace(/\/+$/, '');
const corsOrigins = optional('CORS_ORIGINS', 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

try {
  const urls = [apiBaseUrl, webBaseUrl, ...corsOrigins].map(
    (value) => new URL(value),
  );

  if (urls.some((url) => !['http:', 'https:'].includes(url.protocol))) {
    throw new Error();
  }
} catch {
  throw new Error(
    'API_BASE_URL, WEB_BASE_URL, and CORS_ORIGINS must contain valid HTTP(S) URLs.',
  );
}

// Railway (and most PaaS) put the app behind one reverse proxy.
const trustProxy = integer(
  'TRUST_PROXY',
  process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RAILWAY_ENVIRONMENT
    ? 1
    : 0,
  { min: 0, max: 5 },
);

const config = Object.freeze({
  environment,
  port,
  trustProxy,
  apiBaseUrl,
  webBaseUrl,
  corsOrigins: Object.freeze(corsOrigins),
  mongodb: Object.freeze({
    uri: required('MONGODB_URI'),
    databaseName: required('MONGODB_DB_NAME'),
  }),
  security: Object.freeze({
    bcryptRounds: integer('BCRYPT_ROUNDS', 12, { min: 10, max: 14 }),
    jwtSecret: optional('JWT_SECRET'),
    jwtExpiresIn: optional('JWT_EXPIRES_IN', '1d'),
    jwtIssuer: optional('JWT_ISSUER', 'appcenar-api'),
    jwtAudience: optional('JWT_AUDIENCE', 'appcenar-web'),
    activationTokenHours: integer('ACTIVATION_TOKEN_HOURS', 24, {
      min: 1,
      max: 168,
    }),
    resetPasswordTokenHours: integer('RESET_PASSWORD_TOKEN_HOURS', 1, {
      min: 1,
      max: 24,
    }),
  }),
  smtp: Object.freeze({
    provider: optional('MAIL_PROVIDER', 'smtp').toLowerCase(),
    brevoApiKey: optional('BREVO_API_KEY'),
    host: optional('SMTP_HOST'),
    port: integer('SMTP_PORT', 587, { min: 1, max: 65535 }),
    secure: boolean('SMTP_SECURE', false),
    user: optional('SMTP_USER'),
    password: optional('SMTP_PASSWORD'),
    from: optional('MAIL_FROM'),
  }),
  uploads: Object.freeze({
    // Railway: point UPLOAD_DIR to a mounted volume so images survive deploys.
    directory: path.resolve(
      optional('UPLOAD_DIR', path.resolve(__dirname, '..', '..', 'uploads')),
    ),
    maxImageSizeMb: integer('MAX_IMAGE_SIZE_MB', 2, { min: 1, max: 10 }),
  }),
});

module.exports = config;
