const express = require('express');
const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');
const controller = require('../controllers/adminUser.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const common = require('../validators/common.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.ADMIN));

const statusBody = [
  body('isActive')
    .isBoolean({ strict: true })
    .withMessage('isActive must be true or false.'),
];

const adminBody = [
  body('firstName').trim().notEmpty().withMessage('First name is required.'),
  body('lastName').trim().notEmpty().withMessage('Last name is required.'),
  body('userName').trim().notEmpty().withMessage('User name is required.'),
  body('email').trim().isEmail().withMessage('Email is invalid.'),
  body('phone').trim().notEmpty().withMessage('Phone is required.'),
  body('identityCard')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\d{3}-?\d{7}-?\d$/)
    .withMessage('identityCard must use the format 000-0000000-0.'),
  body('password')
    .optional()
    .isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    })
    .withMessage('Password is weak.'),
  body('confirmPassword')
    .if(body('password').notEmpty())
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

const idParam = [
  param('id').custom((value) => mongoose.isValidObjectId(value)).withMessage('User id is invalid.'),
];

const listQuery = [
  ...common.pagination,
  query('sortBy').optional().isString(),
  query('sortDirection').optional().isIn(['asc', 'desc']),
  query('isActive').optional().isIn(['true', 'false']),
  query('search').optional().trim().isLength({ max: 100 }),
];

/**
 * @openapi
 * components:
 *   schemas:
 *     AdminInput:
 *       type: object
 *       required: [firstName, lastName, userName, email, phone]
 *       properties:
 *         firstName: { type: string, example: Juan }
 *         lastName: { type: string, example: Pérez }
 *         userName: { type: string, example: juan.admin }
 *         email: { type: string, format: email, example: juan.admin@example.com }
 *         phone: { type: string, example: '8090000000' }
 *         identityCard: { type: string, example: 001-0000000-1, description: Cédula (optional). }
 *         password: { type: string, example: 'P@ssw0rd!', description: Required on create, optional on update. }
 *         confirmPassword: { type: string, example: 'P@ssw0rd!', description: Must match password. }
 */

/**
 * @openapi
 * /api/admin/users/clients:
 *   get:
 *     tags: [Admin Users]
 *     summary: List clients
 *     description: Clients with first name, last name, order count, phone, email and status.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/PageSize'
 *       - $ref: '#/components/parameters/Search'
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: ['true', 'false'] }
 *       - in: query
 *         name: sortBy
 *         description: Field to sort by (e.g. createdAt, firstName, lastName, userName, email).
 *         schema: { type: string, default: createdAt }
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200: { description: Paginated list with items and pagination metadata. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 * /api/admin/users/deliveries:
 *   get:
 *     tags: [Admin Users]
 *     summary: List deliveries
 *     description: Deliveries with first name, last name, delivered order count, phone, email and status.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/PageSize'
 *       - $ref: '#/components/parameters/Search'
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: ['true', 'false'] }
 *       - in: query
 *         name: sortBy
 *         description: Field to sort by (e.g. createdAt, firstName, lastName, userName, email).
 *         schema: { type: string, default: createdAt }
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200: { description: Paginated list with items and pagination metadata. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 * /api/admin/users/commerces:
 *   get:
 *     tags: [Admin Users]
 *     summary: List commerces
 *     description: Commerces with name, logo, order count, phone, opening/closing time, email and status.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/PageSize'
 *       - $ref: '#/components/parameters/Search'
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: ['true', 'false'] }
 *       - in: query
 *         name: sortBy
 *         description: Field to sort by (e.g. createdAt, firstName, lastName, userName, email).
 *         schema: { type: string, default: createdAt }
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200: { description: Paginated list with items and pagination metadata. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 * /api/admin/users/admins:
 *   get:
 *     tags: [Admin Users]
 *     summary: List administrators
 *     description: Administrators. The default admin and the authenticated admin are flagged as non-editable.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/PageSize'
 *       - $ref: '#/components/parameters/Search'
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: ['true', 'false'] }
 *       - in: query
 *         name: sortBy
 *         description: Field to sort by (e.g. createdAt, firstName, lastName, userName, email).
 *         schema: { type: string, default: createdAt }
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200: { description: Paginated list with items and pagination metadata. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 *   post:
 *     tags: [Admin Users]
 *     summary: Create an administrator
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminInput'
 *     responses:
 *       201: { description: Administrator created. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 *       409: { description: userName or email already exists. }
 * /api/admin/users/admins/{id}:
 *   put:
 *     tags: [Admin Users]
 *     summary: Update an administrator
 *     description: The default admin and the authenticated admin cannot be edited.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminInput'
 *     responses:
 *       200: { description: Administrator updated. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 *       404: { description: Administrator not found. }
 *       409: { description: userName or email already exists. }
 * /api/admin/users/{id}/status:
 *   patch:
 *     tags: [Admin Users]
 *     summary: Activate or inactivate a user
 *     description: Applies to clients, deliveries, commerces and editable admins. The default admin and the authenticated admin cannot change status.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean, example: false }
 *     responses:
 *       200: { description: User status updated. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Missing, invalid, or expired token. }
 *       403: { description: The authenticated user is not an Admin. }
 *       404: { description: User not found. }
 */
router.get('/clients', listQuery, validate, controller.getClients);
router.get('/deliveries', listQuery, validate, controller.getDeliveries);
router.get('/commerces', listQuery, validate, controller.getCommerces);
router.get('/admins', listQuery, validate, controller.getAdmins);

router.post(
  '/admins',
  [
    body('password').notEmpty().withMessage('Password is required.'),
    ...adminBody,
  ],
  validate,
  controller.createAdmin,
);
router.put('/admins/:id', [...idParam, ...adminBody], validate, controller.updateAdmin);
router.patch('/:id/status', [...idParam, ...statusBody], validate, controller.updateUserStatus);

module.exports = router;