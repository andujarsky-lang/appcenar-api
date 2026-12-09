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
 *     description: Returns the name and icon of each active commerce type for the client home.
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
 *           enum: [name, createdAt]
 *       - $ref: '#/components/parameters/SortDirection'
 *     responses:
 *       200:
 *         description: Paginated active commerce types.
 *       401:
 *         description: Authentication is required.
 *       403:
 *         description: Client role is required.
 */
router.get('/', listQuery, validate, controller.getCommerceTypes);

module.exports = router;