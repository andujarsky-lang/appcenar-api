const { body, param, query } = require('express-validator');
const common = require('./common.validators');

const keyRule = (location) =>
  location('key')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z][A-Z0-9_]*$/)
    .withMessage('Configuration key is invalid.');

const list = [
  ...common.pagination,
  query('sortBy')
    .optional()
    .isIn(['key', 'type', 'createdAt', 'updatedAt'])
    .withMessage('Sort field is invalid.'),
];

const byKey = [keyRule(param)];

const update = [
  keyRule(param),
  keyRule(body).custom((key, { req }) => key === req.params.key.toUpperCase())
    .withMessage('Body key must match the URL key.'),
  body('value')
    .exists({ values: 'null' })
    .withMessage('Configuration value is required.'),
];

module.exports = {
  byKey,
  list,
  update,
};
