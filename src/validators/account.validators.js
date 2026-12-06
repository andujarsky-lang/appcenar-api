const { body } = require('express-validator');

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const phonePattern = /^[0-9+().\s-]+$/;

const optionalText = (field, label, { min = 1, max = 100 } = {}) =>
  body(field)
    .optional()
    .trim()
    .notEmpty()
    .withMessage(`${label} cannot be empty.`)
    .bail()
    .isLength({ min, max })
    .withMessage(`${label} must contain between ${min} and ${max} characters.`);

const person = [
  optionalText('firstName', 'First name', { min: 2, max: 60 }),
  optionalText('lastName', 'Last name', { min: 2, max: 60 }),
  optionalText('phone', 'Phone', { min: 7, max: 20 })
    .matches(phonePattern)
    .withMessage('Phone contains invalid characters.'),
];

const commerce = [
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Email is invalid.')
    .bail()
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
    }),
  optionalText('phone', 'Phone', { min: 7, max: 20 })
    .matches(phonePattern)
    .withMessage('Phone contains invalid characters.'),
  body('openingTime')
    .optional()
    .matches(timePattern)
    .withMessage('Opening time must use HH:mm format.'),
  body('closingTime')
    .optional()
    .matches(timePattern)
    .withMessage('Closing time must use HH:mm format.'),
];

module.exports = {
  commerce,
  person,
};
