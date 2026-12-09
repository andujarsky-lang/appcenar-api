const jwt = require('jsonwebtoken');
const config = require('../config/environment');

const getSecret = () => {
  if (
    !config.security.jwtSecret ||
    config.security.jwtSecret.length < 32 ||
    config.security.jwtSecret.startsWith('<')
  ) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }

  return config.security.jwtSecret;
};

const signToken = (userId) =>
  jwt.sign({}, getSecret(), {
    algorithm: 'HS256',
    audience: config.security.jwtAudience,
    expiresIn: config.security.jwtExpiresIn,
    issuer: config.security.jwtIssuer,
    subject: userId.toString(),
  });

const verifyToken = (token) =>
  jwt.verify(token, getSecret(), {
    algorithms: ['HS256'],
    audience: config.security.jwtAudience,
    issuer: config.security.jwtIssuer,
  });

module.exports = {
  signToken,
  verifyToken,
};
