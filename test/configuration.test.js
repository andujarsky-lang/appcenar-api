const assert = require('node:assert/strict');
const test = require('node:test');
const { CONFIGURATION_TYPES } = require('../src/constants/domain');
const {
  coerceConfigurationValue,
} = require('../src/services/configuration.service');
const {
  paginationMetadata,
  sortFrom,
} = require('../src/utils/pagination');

test('ITBIS accepts numeric input and numeric strings', () => {
  const configuration = {
    key: 'ITBIS',
    type: CONFIGURATION_TYPES.NUMBER,
  };

  assert.equal(coerceConfigurationValue(configuration, 18), 18);
  assert.equal(coerceConfigurationValue(configuration, '18.5'), 18.5);
});

test('ITBIS rejects values outside the percentage range', () => {
  const configuration = {
    key: 'ITBIS',
    type: CONFIGURATION_TYPES.NUMBER,
  };

  assert.throws(
    () => coerceConfigurationValue(configuration, 101),
    /between 0 and 100/,
  );
  assert.throws(
    () => coerceConfigurationValue(configuration, 'not-a-number'),
    /valid number/,
  );
});

test('configuration values are coerced according to their stored type', () => {
  assert.equal(
    coerceConfigurationValue(
      { key: 'ENABLED', type: CONFIGURATION_TYPES.BOOLEAN },
      'false',
    ),
    false,
  );
  assert.equal(
    coerceConfigurationValue(
      { key: 'LABEL', type: CONFIGURATION_TYPES.STRING },
      '  AppCenar  ',
    ),
    'AppCenar',
  );
});

test('pagination metadata and sort defaults are deterministic', () => {
  assert.deepEqual(
    paginationMetadata({ page: 2, pageSize: 10, totalItems: 21 }),
    {
      page: 2,
      pageSize: 10,
      totalItems: 21,
      totalPages: 3,
    },
  );
  assert.deepEqual(
    sortFrom({}, ['name', 'createdAt'], {
      field: 'name',
      direction: 'asc',
    }),
    { name: 1 },
  );
});
