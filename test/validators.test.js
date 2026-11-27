const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const request = require('supertest');
const { errorHandler } = require('../src/middlewares/errorHandler');
const validate = require('../src/middlewares/validate');
const commerceTypeValidators = require('../src/validators/commerceType.validators');
const configurationValidators = require('../src/validators/configuration.validators');

const app = express();
app.use(express.json());
app.get(
  '/commerce-types',
  commerceTypeValidators.list,
  validate,
  (request_, response) => response.json({ ok: true }),
);
app.put(
  '/configurations/:key',
  configurationValidators.update,
  validate,
  (request_, response) => response.json({ ok: true }),
);
app.use(errorHandler);

test('commerce type list accepts supported filters', async () => {
  const response = await request(app)
    .get(
      '/commerce-types?page=2&pageSize=20&sortBy=name&sortDirection=desc&isActive=true',
    )
    .expect(200);

  assert.equal(response.body.ok, true);
});

test('commerce type list rejects unsupported filters', async () => {
  const response = await request(app)
    .get('/commerce-types?page=0&isActive=maybe')
    .expect(400);

  assert.equal(response.body.status, 400);
  assert.ok(response.body.errors.some((error) => error.field === 'page'));
  assert.ok(response.body.errors.some((error) => error.field === 'isActive'));
});

test('configuration update requires matching URL and body keys', async () => {
  await request(app)
    .put('/configurations/itbis')
    .send({ key: 'itbis', value: '18' })
    .expect(200);

  const response = await request(app)
    .put('/configurations/itbis')
    .send({ key: 'OTHER', value: 18 })
    .expect(400);

  assert.ok(response.body.errors.some((error) => error.field === 'key'));
});
