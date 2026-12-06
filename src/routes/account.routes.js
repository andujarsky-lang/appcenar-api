const express = require('express');
const controller = require('../controllers/account.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateImage = require('../middlewares/validateImage');
const { uploader } = require('../config/upload');
const validators = require('../validators/account.validators');

const router = express.Router();

router.use(authenticate, authorize(USER_ROLES.COMMERCE));

router.get('/me', controller.getAccountProfile);

router.patch(
    '/me',
    uploader('commerces').single('logo'),
    validateImage,
    validators.accountProfile,
    validate,
    controller.updateAccountProfile,
);

module.exports = router;