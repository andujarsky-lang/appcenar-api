const express = require('express');
const controller = require('../controllers/configuration.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validators = require('../validators/configuration.validators');

const router = express.Router();

router.use(authenticate, authorize(USER_ROLES.ADMIN));

/**
 * @openapi
 * /api/configurations:
 *   get:
 *     tags: [Configurations]
 *     summary: List system configurations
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
 *           enum: [key, type, createdAt, updatedAt]
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200:
 *         description: Paginated configuration list.
 *       401:
 *         description: Authentication is required.
 *       403:
 *         description: Admin role is required.
 */
router.get('/', validators.list, validate, controller.listConfigurations);

/**
 * @openapi
 * /api/configurations/{key}:
 *   get:
 *     tags: [Configurations]
 *     summary: Get a system configuration by key
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Configuration found.
 *       404:
 *         description: Configuration was not found.
 *   put:
 *     tags: [Configurations]
 *     summary: Update a system configuration
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [key, value]
 *             properties:
 *               key:
 *                 type: string
 *                 example: ITBIS
 *               value:
 *                 oneOf:
 *                   - type: string
 *                   - type: number
 *                   - type: boolean
 *     responses:
 *       200:
 *         description: Configuration updated.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       404:
 *         description: Configuration was not found.
 */
router.get('/:key', validators.byKey, validate, controller.getConfiguration);
router.put(
  '/:key',
  validators.update,
  validate,
  controller.updateConfiguration,
);

module.exports = router;
