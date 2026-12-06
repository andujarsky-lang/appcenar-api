const { body } = require('express-validator');

const deliveryProfile = [
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required.')
        .isLength({ max: 80 }),

    body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required.')
        .isLength({ max: 80 }),

    body('phone')
        .trim()
        .matches(/^\+?[\d\s()-]{7,20}$/)
        .withMessage('Enter a valid phone number.'),
];

module.exports = {
    deliveryProfile,
};