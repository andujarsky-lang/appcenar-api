const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');
const { ORDER_STATUSES } = require('../constants/domain');

const objectId = (field, label) =>
  body(field)
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage(`${label} is invalid.`);

const orderIdParam = [
  param('id')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Order id is invalid.'),
];

const orderListQuery = [
  query('status')
    .optional()
    .isIn(Object.values(ORDER_STATUSES))
    .withMessage('Status is invalid.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be greater than zero.'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Page size must be between 1 and 100.'),
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'status', 'total'])
    .withMessage('Sort field is invalid.'),
  query('sortDirection')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort direction must be asc or desc.'),
];

const createOrder = [
  objectId('addressId', 'Address id'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one order item is required.')
    .custom((items) => {
      const productIds = items.map((item) => item?.productId);
      return new Set(productIds).size === productIds.length;
    })
    .withMessage('The same product cannot appear more than once.'),
  body('items.*.productId')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Product id is invalid.'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer.')
    .toInt(),
];

module.exports = {
  createOrder,
  orderIdParam,
  orderListQuery,
};
