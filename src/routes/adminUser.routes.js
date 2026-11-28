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
 * /api/admin/users/clients:
 *   get:
 *     tags: [Admin Users]
 *     summary: List clients
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated clients.
 * /api/admin/users/deliveries:
 *   get:
 *     tags: [Admin Users]
 *     summary: List deliveries
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated deliveries.
 * /api/admin/users/commerces:
 *   get:
 *     tags: [Admin Users]
 *     summary: List commerces
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated commerces.
 * /api/admin/users/admins:
 *   get:
 *     tags: [Admin Users]
 *     summary: List administrators
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated administrators.
 *   post:
 *     tags: [Admin Users]
 *     summary: Create an administrator
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Administrator created.
 * /api/admin/users/admins/{id}:
 *   put:
 *     tags: [Admin Users]
 *     summary: Update an administrator
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Administrator updated.
 * /api/admin/users/{id}/status:
 *   patch:
 *     tags: [Admin Users]
 *     summary: Update user status
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User status updated.
 */
router.get('/clients', listQuery, validate, controller.getClients);
router.get('/deliveries', listQuery, validate, controller.getDeliveries);
router.get('/commerces', listQuery, validate, controller.getCommerces);
router.get('/admins', listQuery, validate, controller.getAdmins);

router.post('/admins', adminBody, validate, controller.createAdmin);
router.put('/admins/:id', [...idParam, ...adminBody], validate, controller.updateAdmin);
router.patch('/users/:id/status', [...idParam, ...statusBody], validate, controller.updateUserStatus);

module.exports = router;