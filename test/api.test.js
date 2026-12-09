const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');
const app = require('../src/app');

test('GET /api/health returns the API status', async () => {
  const response = await request(app).get('/api/health').expect(200);

  assert.deepEqual(response.body, {
    status: 'ok',
    environment: 'test',
  });
});

test('GET /api-docs.json exposes the OpenAPI document', async () => {
  const response = await request(app).get('/api-docs.json').expect(200);

  assert.equal(response.body.openapi, '3.0.3');
  assert.ok(response.body.paths['/api/auth/login']);
  assert.ok(response.body.paths['/api/auth/register-client']);
  assert.ok(response.body.paths['/api/auth/register-delivery']);
  assert.ok(response.body.paths['/api/auth/register-commerce']);
  assert.ok(response.body.paths['/api/auth/confirm-email']);
  assert.ok(response.body.paths['/api/auth/forgot-password']);
  assert.ok(response.body.paths['/api/auth/reset-password']);
  assert.ok(response.body.paths['/api/account/me']);
  assert.ok(response.body.paths['/api/configurations']);
  assert.ok(response.body.paths['/api/configurations/{key}']);
  assert.ok(response.body.paths['/api/admin/commerce-types']);
  assert.ok(response.body.paths['/api/admin/commerce-types/{id}']);
  assert.ok(response.body.paths['/api/admin/dashboard']);
  assert.ok(response.body.paths['/api/admin/users/clients']);
  assert.ok(response.body.paths['/api/addresses']);
  assert.ok(response.body.paths['/api/addresses/{id}']);
  assert.ok(response.body.paths['/api/commerce-types']);
  assert.ok(response.body.paths['/api/commerce']);
  assert.ok(response.body.paths['/api/commerce/{commerceId}/catalog']);
  assert.ok(response.body.paths['/api/favorites']);
  assert.ok(response.body.paths['/api/favorites/{commerceId}']);
  assert.ok(response.body.paths['/api/categories']);
  assert.ok(response.body.paths['/api/categories/{id}']);
  assert.ok(response.body.paths['/api/products']);
  assert.ok(response.body.paths['/api/products/{id}']);
  assert.ok(response.body.paths['/api/orders']);
  assert.ok(response.body.paths['/api/orders/my-orders']);
  assert.ok(response.body.paths['/api/orders/my-orders/{id}']);
  assert.ok(response.body.paths['/api/orders/commerce']);
  assert.ok(response.body.paths['/api/orders/commerce/{id}']);
  assert.ok(response.body.paths['/api/orders/delivery']);
  assert.ok(response.body.paths['/api/orders/delivery/{id}']);
  assert.ok(response.body.paths['/api/orders/{id}/assign-delivery']);
  assert.ok(response.body.paths['/api/orders/{id}/complete']);
  assert.ok(response.body.paths['/api/configurations'].get);
  assert.ok(response.body.paths['/api/configurations/{key}'].get);
  assert.ok(response.body.paths['/api/configurations/{key}'].put);
  assert.ok(response.body.paths['/api/admin/commerce-types'].get);
  assert.ok(response.body.paths['/api/admin/commerce-types'].post);
  assert.ok(response.body.paths['/api/admin/commerce-types/{id}'].get);
  assert.ok(response.body.paths['/api/admin/commerce-types/{id}'].put);
  assert.ok(response.body.paths['/api/admin/commerce-types/{id}'].delete);
});

test('unknown routes return the shared 404 response', async () => {
  const response = await request(app).get('/api/unknown').expect(404);

  assert.equal(response.body.status, 404);
  assert.match(response.body.message, /Route not found/);
});

test('registration rejects incomplete user data without reaching MongoDB', async () => {
  const response = await request(app)
    .post('/api/auth/register-client')
    .field('firstName', '')
    .expect(400);

  assert.equal(response.body.status, 400);
  assert.ok(response.body.errors.length > 0);
  assert.ok(
    response.body.errors.some((error) => error.field === 'profileImage'),
  );
});

test('registration rejects unsupported upload types', async () => {
  const response = await request(app)
    .post('/api/auth/register-client')
    .attach('profileImage', Buffer.from('not-an-image'), {
      filename: 'profile.txt',
      contentType: 'text/plain',
    })
    .expect(400);

  assert.equal(response.body.status, 400);
  assert.match(response.body.message, /Only JPG, PNG, and WEBP/);
});

test('registration rejects files that spoof an allowed image MIME type', async () => {
  const response = await request(app)
    .post('/api/auth/register-client')
    .attach('profileImage', Buffer.from('not-an-image'), {
      filename: 'profile.jpg',
      contentType: 'image/jpeg',
    })
    .expect(400);

  assert.equal(response.body.status, 400);
  assert.match(response.body.message, /file content/);
});

test('email confirmation requires a valid activation token', async () => {
  const response = await request(app)
    .post('/api/auth/confirm-email')
    .send({ token: 'invalid' })
    .expect(400);

  assert.equal(response.body.status, 400);
  assert.ok(response.body.errors.some((error) => error.field === 'token'));
});

test('login validates required credentials before querying MongoDB', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ userNameOrEmail: '', password: '' })
    .expect(400);

  assert.ok(
    response.body.errors.some(
      (error) => error.field === 'userNameOrEmail',
    ),
  );
  assert.ok(
    response.body.errors.some((error) => error.field === 'password'),
  );
});

test('password reset validates token and matching strong passwords', async () => {
  const response = await request(app)
    .post('/api/auth/reset-password')
    .send({
      token: 'invalid',
      password: 'weak',
      confirmPassword: 'different',
    })
    .expect(400);

  assert.ok(response.body.errors.some((error) => error.field === 'token'));
  assert.ok(
    response.body.errors.some((error) => error.field === 'password'),
  );
  assert.ok(
    response.body.errors.some(
      (error) => error.field === 'confirmPassword',
    ),
  );
});

test('CORS rejects origins outside the configured allowlist', async () => {
  const response = await request(app)
    .get('/api/health')
    .set('Origin', 'https://untrusted.example')
    .expect(403);

  assert.equal(response.body.status, 403);
});

test('configuration endpoints require authentication', async () => {
  const response = await request(app).get('/api/configurations').expect(401);

  assert.equal(response.body.status, 401);
  assert.match(response.body.message, /Authentication is required/);
});

test('commerce type administration requires authentication', async () => {
  const response = await request(app)
    .get('/api/admin/commerce-types')
    .expect(401);

  assert.equal(response.body.status, 401);
  assert.match(response.body.message, /Authentication is required/);
});

test('day 27 catalog management endpoints require authentication', async () => {
  for (const path of ['/api/favorites', '/api/categories', '/api/products']) {
    const response = await request(app).get(path).expect(401);
    assert.equal(response.body.status, 401);
  }
});

test('favorite endpoints require authentication on every method', async () => {
  const list = await request(app).get('/api/favorites').expect(401);
  assert.equal(list.body.status, 401);

  const create = await request(app)
    .post('/api/favorites')
    .send({ commerceId: '000000000000000000000000' })
    .expect(401);
  assert.equal(create.body.status, 401);

  const remove = await request(app)
    .delete('/api/favorites/000000000000000000000000')
    .expect(401);
  assert.equal(remove.body.status, 401);
});

test('favorites OpenAPI document covers every failure mode', async () => {
  const response = await request(app).get('/api-docs.json').expect(200);
  const favorites = response.body.paths['/api/favorites'];

  assert.deepEqual(Object.keys(favorites.get.responses).sort(), [
    '200',
    '400',
    '401',
    '403',
  ]);
  assert.deepEqual(Object.keys(favorites.post.responses).sort(), [
    '201',
    '400',
    '401',
    '403',
    '404',
    '409',
  ]);

  const remove = response.body.paths['/api/favorites/{commerceId}'];
  assert.deepEqual(Object.keys(remove.delete.responses).sort(), [
    '204',
    '400',
    '401',
    '403',
    '404',
  ]);
});

test('order endpoints require authentication', async () => {
  const response = await request(app).get('/api/orders/my-orders').expect(401);

  assert.equal(response.body.status, 401);
  assert.match(response.body.message, /Authentication is required/);
});

test('account endpoints require authentication', async () => {
  const response = await request(app).get('/api/account/me').expect(401);

  assert.equal(response.body.status, 401);
  assert.match(response.body.message, /Authentication is required/);
});
