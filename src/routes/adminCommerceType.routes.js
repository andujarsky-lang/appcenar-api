const express = require('express');
const { uploader } = require('../config/upload');
const controller = require('../controllers/commerceType.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateImage = require('../middlewares/validateImage');
const validators = require('../validators/commerceType.validators');

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /api/admin/commerce-types:
 *   get:
 *     tags: [Commerce Types]
 *     summary: List commerce types
 *     description: Admins see all records; Clients see active records only.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/PageSize'
 *       - $ref: '#/components/parameters/Search'
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, isActive, createdAt, updatedAt]
 *       - $ref: '#/components/parameters/SortDirection'
 *       - in: query
 *         name: isActive
 *         description: Admin-only filter; Clients always receive active records.
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Paginated commerce type list.
 *       401:
 *         description: Authentication is required.
 *       403:
 *         description: Admin or Client role is required.
 *   post:
 *     tags: [Commerce Types]
 *     summary: Create a commerce type
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, icon]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               icon:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Commerce type created.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Commerce type name already exists.
 */
router.get(
  '/',
  authorize(USER_ROLES.ADMIN, USER_ROLES.CLIENT),
  validators.list,
  validate,
  controller.listCommerceTypes,
);
router.post(
  '/',
  authorize(USER_ROLES.ADMIN),
  uploader('commerce-types').single('icon'),
  validateImage,
  validators.create,
  validate,
  controller.createCommerceType,
);

/**
 * @openapi
 * /api/admin/commerce-types/{id}:
 *   get:
 *     tags: [Commerce Types]
 *     summary: Get a commerce type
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
 *         description: Commerce type found.
 *       404:
 *         description: Commerce type was not found.
 *   put:
 *     tags: [Commerce Types]
 *     summary: Update a commerce type
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               icon:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Commerce type updated.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       404:
 *         description: Commerce type was not found.
 *   delete:
 *     tags: [Commerce Types]
 *     summary: Hard-delete a commerce type and all related commerce data
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Commerce type and related data deleted.
 *       404:
 *         description: Commerce type was not found.
 */
router.get(
  '/:id',
  authorize(USER_ROLES.ADMIN, USER_ROLES.CLIENT),
  validators.id,
  validate,
  controller.getCommerceType,
);
router.put(
  '/:id',
  authorize(USER_ROLES.ADMIN),
  uploader('commerce-types').single('icon'),
  validateImage,
  validators.update,
  validate,
  controller.updateCommerceType,
);
router.delete(
  '/:id',
  authorize(USER_ROLES.ADMIN),
  validators.id,
  validate,
  controller.deleteCommerceType,
);

module.exports = router;
