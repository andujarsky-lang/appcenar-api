const express = require('express');
const controller = require('../controllers/favorite.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validators = require('../validators/catalogManagement.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.CLIENT));

/**
 * @openapi
 * /api/favorites:
 *   get:
 *     tags: [Favorites]
 *     summary: List the authenticated client's favorite commerces
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/PageSize' }
 *       - { $ref: '#/components/parameters/Search' }
 *       - { $ref: '#/components/parameters/SortDirection' }
 *     responses:
 *       200: { description: Paginated favorite commerces. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Authentication is required. }
 *       403: { description: Client role is required. }
 *   post:
 *     tags: [Favorites]
 *     summary: Add an active commerce to favorites
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [commerceId]
 *             properties:
 *               commerceId: { type: string }
 *     responses:
 *       201: { description: Favorite created. }
 *       400: { description: Commerce id is invalid, or the commerce is not active. }
 *       401: { description: Authentication is required. }
 *       403: { description: Client role is required. }
 *       404: { description: Commerce not found. }
 *       409: { description: Favorite already exists. }
 */
router.get('/', validators.pagination, validate, controller.getFavorites);
router.post('/', validators.favoriteCreate, validate, controller.addFavorite);

/**
 * @openapi
 * /api/favorites/{commerceId}:
 *   delete:
 *     tags: [Favorites]
 *     summary: Remove a commerce from favorites
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: commerceId, required: true, schema: { type: string } }
 *     responses:
 *       204: { description: Favorite removed. }
 *       400: { description: Commerce id is invalid. }
 *       401: { description: Authentication is required. }
 *       403: { description: Client role is required. }
 *       404: { description: Favorite not found. }
 */
router.delete(
  '/:commerceId',
  validators.favoriteCommerceParam,
  validate,
  controller.removeFavorite,
);

module.exports = router;
