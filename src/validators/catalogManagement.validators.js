const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');

const objectIdParam = (label) => [
  param('id')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage(`${label} id is invalid.`),
];

const pagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page is invalid.'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Page size must be between 1 and 100.'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot exceed 100 characters.'),
  query('sortDirection')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort direction must be asc or desc.'),
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be boolean.'),
];

const categoryBody = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required.'),
];

const categoryList = [
  ...pagination,
  query('sortBy')
    .optional()
    .isIn(['name', 'isActive', 'createdAt', 'updatedAt'])
    .withMessage('Sort field is invalid.'),
];

const productList = [
  ...pagination,
  query('categoryId')
    .optional()
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Category id is invalid.'),
  query('sortBy')
    .optional()
    .isIn(['name', 'price', 'isActive', 'createdAt', 'updatedAt'])
    .withMessage('Sort field is invalid.'),
];

const productBody = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required.'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number.')
    .toFloat(),
  body('categoryId')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Category id is invalid.'),
];

const productCreate = [
  ...productBody,
  body('image').custom((value, { req }) => {
    if (!req.file) throw new Error('Product image is required.');
    return true;
  }),
];

const favoriteCreate = [
  body('commerceId')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Commerce id is invalid.'),
];

const favoriteCommerceParam = [
  param('commerceId')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Commerce id is invalid.'),
];

module.exports = {
  categoryBody,
  categoryId: objectIdParam('Category'),
  categoryList,
  favoriteCommerceParam,
  favoriteCreate,
  pagination,
  productBody,
  productCreate,
  productId: objectIdParam('Product'),
  productList,
};
