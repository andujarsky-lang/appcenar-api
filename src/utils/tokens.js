const crypto = require('node:crypto');

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const createToken = () => {
  const token = crypto.randomBytes(32).toString('base64url');

  return {
    token,
    tokenHash: hashToken(token),
  };
};

module.exports = {
  createToken,
  hashToken,
};
