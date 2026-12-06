const { body } = require('express-validator');

const accountProfile = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address.')
        .normalizeEmail(),

    body('phone')
        .trim()
        .matches(/^\+?[\d\s()-]{7,20}$/)
        .withMessage('Enter a valid phone number.'),

    body('openingTime')
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Enter a valid opening time.'),

    body('closingTime')
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Enter a valid closing time.'),
];

module.exports = {
    accountProfile,
};