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

const config = Object.freeze({
  environment,
  port: Number(process.env.PORT || 3000),
  mongodb: Object.freeze({
    uri: required('MONGODB_URI'),
    databaseName: required('MONGODB_DB_NAME'),
  }),
});

module.exports = config;
