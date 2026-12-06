const express = require('express');
const controller = require('../controllers/delivery.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateImage = require('../middlewares/validateImage');
const { uploader } = require('../config/upload');
const validators = require('../validators/delivery.validators');

const router = express.Router();

router.use(authenticate, authorize(USER_ROLES.DELIVERY));

router.get('/me', controller.getDeliveryProfile);

router.patch(
    '/me',
    uploader('users').single('profileImage'),
    validateImage,
    validators.deliveryProfile,
    validate,
    controller.updateDeliveryProfile
);

module.exports = router;