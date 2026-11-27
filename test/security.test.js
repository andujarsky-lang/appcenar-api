const assert = require('node:assert/strict');
const test = require('node:test');
const { signToken, verifyToken } = require('../src/utils/jwt');
const { createToken, hashToken } = require('../src/utils/tokens');

test('activation tokens are random and only their hashes need persistence', () => {
  const first = createToken();
  const second = createToken();

  assert.notEqual(first.token, second.token);
  assert.notEqual(first.token, first.tokenHash);
  assert.equal(first.tokenHash, hashToken(first.token));
  assert.equal(first.tokenHash.length, 64);
});

test('JWT tokens enforce the configured issuer and audience', () => {
  const token = signToken('690000000000000000000001');
  const payload = verifyToken(token);

  assert.equal(payload.sub, '690000000000000000000001');
  assert.equal(payload.iss, 'appcenar-api');
  assert.equal(payload.aud, 'appcenar-web');
});
