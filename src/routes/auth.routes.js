const express = require('express');
const { ipKeyGenerator, rateLimit } = require('express-rate-limit');
const config = require('../config/environment');
const { uploader } = require('../config/upload');
const controller = require('../controllers/auth.controller');
const validateImage = require('../middlewares/validateImage');
const validate = require('../middlewares/validate');
const validators = require('../validators/auth.validators');

const router = express.Router();

// The web app calls the API from its own server, so every visitor shares
// the web server's IP. Keying by IP + account keeps brute-force protection
// per account without blocking all users after a few logins.
const accountKey = (request) => {
  const account = String(
    request.body?.userNameOrEmail || request.body?.token || '',
  )
    .trim()
    .toLowerCase()
    .slice(0, 200);

  return `${ipKeyGenerator(request.ip)}:${account}`;
};

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => config.environment === 'test',
  handler: (request, response) => {
    response.status(429).json({
      status: 429,
      message: 'Too many registration attempts. Please try again later.',
    });
  },
});
const authenticationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: accountKey,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => config.environment === 'test',
  handler: (request, response) => {
    response.status(429).json({
      status: 429,
      message: 'Too many authentication attempts. Please try again later.',
    });
  },
});

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Sign in with a user name or email
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userNameOrEmail, password]
 *             properties:
 *               userNameOrEmail: { type: string }
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: JWT and authenticated user. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Invalid credentials or inactive account. }
 *       429: { description: Too many attempts. }
 */
router.post(
  '/login',
  authenticationLimiter,
  validators.login,
  validate,
  controller.login,
);

/**
 * @openapi
 * /api/auth/register-client:
 *   post:
 *     tags: [Auth]
 *     summary: Register a Client
 *     description: Creates an inactive account and sends a one-time activation link.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *     responses:
 *       201:
 *         description: Account created and activation email sent.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email or user name already exists.
 *       429:
 *         description: Too many registration attempts.
 *       502:
 *         description: Activation email could not be sent.
 */
router.post(
  '/register-client',
  registrationLimiter,
  uploader('users').single('profileImage'),
  validateImage,
  validators.registerUser,
  validate,
  controller.registerClient,
);

/**
 * @openapi
 * /api/auth/register-delivery:
 *   post:
 *     tags: [Auth]
 *     summary: Register a Delivery
 *     description: Creates an inactive, available delivery and sends a one-time activation link.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *     responses:
 *       201:
 *         description: Account created and activation email sent.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email or user name already exists.
 *       429:
 *         description: Too many registration attempts.
 *       502:
 *         description: Activation email could not be sent.
 */
router.post(
  '/register-delivery',
  registrationLimiter,
  uploader('users').single('profileImage'),
  validateImage,
  validators.registerUser,
  validate,
  controller.registerDelivery,
);

/**
 * @openapi
 * /api/auth/register-commerce:
 *   post:
 *     tags: [Auth]
 *     summary: Register a Commerce
 *     description: Atomically creates an inactive user and its commerce, then sends an activation link.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CommerceRegistration'
 *     responses:
 *       201:
 *         description: Commerce created and activation email sent.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email or user name already exists.
 *       429:
 *         description: Too many registration attempts.
 *       502:
 *         description: Activation email could not be sent.
 */
router.post(
  '/register-commerce',
  registrationLimiter,
  uploader('commerces').single('logo'),
  validateImage,
  validators.registerCommerce,
  validate,
  controller.registerCommerce,
);

/**
 * @openapi
 * /api/auth/confirm-email:
 *   post:
 *     tags: [Auth]
 *     summary: Confirm an email address
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token:
 *                 type: string
 *     responses:
 *       200:
 *         description: Account activated.
 *       400:
 *         description: Activation link is invalid or expired.
 *       404:
 *         description: Activation token was not found.
 */
router.post(
  '/confirm-email',
  validators.activateAccount,
  validate,
  controller.activateAccount,
);

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request a password reset email
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userNameOrEmail]
 *             properties:
 *               userNameOrEmail: { type: string }
 *     responses:
 *       200: { description: Generic recovery response. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       429: { description: Too many attempts. }
 *       502: { description: Recovery email could not be sent. }
 * /api/auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Set a new password using a reset token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password, confirmPassword]
 *             properties:
 *               token: { type: string }
 *               password: { type: string, format: password }
 *               confirmPassword: { type: string, format: password }
 *     responses:
 *       200: { description: Password updated. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       429: { description: Too many attempts. }
 */
router.post(
  '/forgot-password',
  authenticationLimiter,
  validators.forgotPassword,
  validate,
  controller.forgotPassword,
);
router.post(
  '/reset-password',
  authenticationLimiter,
  validators.resetPassword,
  validate,
  controller.resetPassword,
);

module.exports = router;
