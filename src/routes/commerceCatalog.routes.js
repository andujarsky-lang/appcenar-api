const express = require('express');
const { query } = require('express-validator');
const controller = require('../controllers/commerceCatalog.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const common = require('../validators/common.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.CLIENT));

const listQuery = [
  ...common.pagination,
  query('commerceTypeId').optional().isMongoId().withMessage('Commerce type id is invalid.'),
  query('search').optional().trim().isLength({ max: 100 }),
  query('sortBy').optional().isIn(['name', 'createdAt']),
  query('sortDirection').optional().isIn(['asc', 'desc']),
];

const commerceListQuery = [
  ...common.pagination,
  query('commerceTypeId')
    .notEmpty()
    .withMessage('Commerce type is required.')
    .bail()
    .isMongoId()
    .withMessage('Commerce type id is invalid.'),
  query('search').optional().trim().isLength({ max: 100 }),
  query('sortBy').optional().isIn(['name', 'createdAt']),
  query('sortDirection').optional().isIn(['asc', 'desc']),
];

/**
 * @openapi
 * /api/commerce-types:
 *   get:
 *     tags: [Commerce Catalog]
 *     summary: List active commerce types for clients
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated active commerce types.
 * /api/commerce:
 *   get:
 *     tags: [Commerce Catalog]
 *     summary: List active commerces by type
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: commerceTypeId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated commerces with favorite markers.
 * /api/commerce/{commerceId}/catalog:
 *   get:
 *     tags: [Commerce Catalog]
 *     summary: Get a commerce catalog grouped by categories
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commerceId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Commerce catalog.
 *       404:
 *         description: Commerce was not found.
 */
router.get('/commerce-types', listQuery, validate, controller.getCommerceTypes);
router.get('/', commerceListQuery, validate, controller.getCommercesByType);
router.get(
  '/:commerceId/catalog',
  common.mongoIdParam('commerceId', 'Commerce'),
  validate,
  controller.getCommerceCatalog,
);

module.exports = router;