const { body } = require('express-validator');
const mongoose = require('mongoose');
const { USER_ROLES } = require('../constants/domain');
const { CommerceType, User } = require('../models');
const { conflict } = require('../middlewares/validate');

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const userNamePattern = /^[a-z0-9._-]+$/;
const phonePattern = /^[0-9+().\s-]+$/;

const requiredText = (field, label, { min = 1, max = 100 } = {}) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required.`)
    .bail()
    .isLength({ min, max })
    .withMessage(`${label} must contain between ${min} and ${max} characters.`);

const emailRules = () =>
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .bail()
    .isEmail()
    .withMessage('Email is invalid.')
    .bail()
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
    })
    .custom(async (email) => {
      if (await User.exists({ email })) {
        throw new Error('Email is already registered.');
      }
    })
    .withMessage(conflict('Email is already registered.'));

const userNameRules = () =>
  body('userName')
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage('User name is required.')
    .bail()
    .isLength({ min: 3, max: 30 })
    .withMessage('User name must contain between 3 and 30 characters.')
    .bail()
    .matches(userNamePattern)
    .withMessage(
      'User name can only contain letters, numbers, dots, hyphens, and underscores.',
    )
    .bail()
    .custom(async (userName) => {
      if (await User.exists({ userName })) {
        throw new Error('User name is already in use.');
      }
    })
    .withMessage(conflict('User name is already in use.'));

const phoneRules = () =>
  requiredText('phone', 'Phone', { min: 7, max: 20 })
    .matches(phonePattern)
    .withMessage('Phone contains invalid characters.');

const passwordRules = () => [
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .bail()
    .isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    })
    .withMessage(
      'Password must contain at least 8 characters, including uppercase, lowercase, number, and symbol.',
    )
    .bail()
    .custom(
      (password) =>
        Buffer.byteLength(password, 'utf8') <= 72 ||
        Promise.reject(new Error('Password cannot exceed 72 bytes.')),
    ),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Password confirmation is required.')
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

const requiredImage = (field, label) =>
  body(field).custom((value, { req }) => {
    if (!req.file) {
      throw new Error(`${label} is required.`);
    }

    return true;
  });

const registerUser = [
  requiredText('firstName', 'First name', { min: 2, max: 60 }),
  requiredText('lastName', 'Last name', { min: 2, max: 60 }),
  phoneRules(),
  emailRules(),
  userNameRules(),
  requiredImage('profileImage', 'Profile image'),
  ...passwordRules(),
];

const registerCommerce = [
  requiredText('name', 'Commerce name', { min: 2, max: 100 }),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters.'),
  phoneRules(),
  emailRules(),
  userNameRules(),
  body('openingTime')
    .notEmpty()
    .withMessage('Opening time is required.')
    .bail()
    .matches(timePattern)
    .withMessage('Opening time must use HH:mm format.'),
  body('closingTime')
    .notEmpty()
    .withMessage('Closing time is required.')
    .bail()
    .matches(timePattern)
    .withMessage('Closing time must use HH:mm format.')
    .bail()
    .custom((closingTime, { req }) => closingTime !== req.body.openingTime)
    .withMessage('Opening and closing times must be different.'),
  body('commerceTypeId')
    .notEmpty()
    .withMessage('Commerce type is required.')
    .bail()
    .custom(async (id) => {
      if (
        !mongoose.isValidObjectId(id) ||
        !(await CommerceType.exists({ _id: id, isActive: true }))
      ) {
        throw new Error('Commerce type does not exist or is inactive.');
      }
    }),
  requiredImage('logo', 'Commerce logo'),
  ...passwordRules(),
];

const activateAccount = [
  body('token')
    .notEmpty()
    .withMessage('Activation token is required.')
    .bail()
    .isLength({ min: 40, max: 100 })
    .withMessage('Activation token is invalid.')
    .bail()
    .matches(/^[A-Za-z0-9_-]+$/)
    .withMessage('Activation token is invalid.'),
];

const login = [
  requiredText('userNameOrEmail', 'User name or email', {
    min: 3,
    max: 254,
  }),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .bail()
    .custom(
      (password) =>
        Buffer.byteLength(password, 'utf8') <= 72 ||
        Promise.reject(new Error('Password cannot exceed 72 bytes.')),
    ),
];

const forgotPassword = [
  requiredText('userNameOrEmail', 'User name or email', {
    min: 3,
    max: 254,
  }),
];

const resetPassword = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required.')
    .bail()
    .isLength({ min: 40, max: 100 })
    .withMessage('Reset token is invalid.')
    .bail()
    .matches(/^[A-Za-z0-9_-]+$/)
    .withMessage('Reset token is invalid.'),
  ...passwordRules(),
];

module.exports = {
  activateAccount,
  forgotPassword,
  login,
  registerCommerce,
  registerUser,
  resetPassword,
};
