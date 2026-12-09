const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');
const common = require('./common.validators');

const id = [
  param('id')
    .custom((value) => mongoose.isValidObjectId(value))
    .withMessage('Commerce type identifier is invalid.'),
];

const list = [
  ...common.pagination,
  query('sortBy')
    .optional()
    .isIn(['name', 'isActive', 'createdAt', 'updatedAt'])
    .withMessage('Sort field is invalid.'),
  query('isActive')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('isActive must be true or false.'),
];

const name = body('name')
  .trim()
  .notEmpty()
  .withMessage('Commerce type name is required.')
  .bail()
  .isLength({ min: 2, max: 100 })
  .withMessage('Commerce type name must contain between 2 and 100 characters.');

const description = body('description')
  .optional({ checkFalsy: true })
  .trim()
  .isLength({ max: 500 })
  .withMessage('Description cannot exceed 500 characters.');

const create = [
  name,
  description,
  body('icon').custom((value, { req }) => {
    if (!req.file) {
      throw new Error('Commerce type icon is required.');
    }

    return true;
  }),
];

const update = [...id, name, description];

module.exports = {
  create,
  id,
  list,
  update,
};
