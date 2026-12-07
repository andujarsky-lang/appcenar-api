const { param, query } = require('express-validator');

const pagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Page size must be an integer between 1 and 100.'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot exceed 100 characters.'),
  query('sortDirection')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort direction must be asc or desc.'),
];

// Validates that a route parameter is a MongoDB ObjectId.
const mongoIdParam = (name, label) =>
  param(name).isMongoId().withMessage(`${label} id is invalid.`);

module.exports = {
  mongoIdParam,
  pagination,
};
