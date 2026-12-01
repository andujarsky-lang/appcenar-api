const express = require('express');
const { uploader } = require('../config/upload');
const controller = require('../controllers/account.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateImage = require('../middlewares/validateImage');
const validators = require('../validators/account.validators');

const router = express.Router();

router.use(authenticate);

const profileUpload = (request, response, next) => {
  const isCommerce = request.user.role.name === USER_ROLES.COMMERCE;
  const folder = isCommerce ? 'commerces' : 'users';
  const field = isCommerce ? 'logo' : 'profileImage';

  return uploader(folder).single(field)(request, response, next);
};

const profileValidation = async (request, response, next) => {
  const rules =
    request.user.role.name === USER_ROLES.COMMERCE
      ? validators.commerce
      : validators.person;

  await Promise.all(rules.map((rule) => rule.run(request)));
  next();
};

/**
 * @openapi
 * /api/account/me:
 *   get:
 *     tags: [Account]
 *     summary: Get the authenticated profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: User profile with role-specific data. }
 *       401: { description: Authentication is required. }
 *   patch:
 *     tags: [Account]
 *     summary: Update the authenticated profile
 *     description: Client and Delivery update personal data; Commerce updates contact data, hours, and logo.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string, format: email }
 *               phone: { type: string }
 *               openingTime: { type: string, example: '08:00' }
 *               closingTime: { type: string, example: '22:00' }
 *               profileImage: { type: string, format: binary }
 *               logo: { type: string, format: binary }
 *     responses:
 *       200: { description: Profile updated. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Authentication is required. }
 *       403: { description: Role cannot update this profile. }
 *       409: { description: Email already exists. }
 */
router.get('/me', controller.getProfile);
router.patch(
  '/me',
  profileUpload,
  validateImage,
  profileValidation,
  validate,
  controller.updateProfile,
);

module.exports = router;
