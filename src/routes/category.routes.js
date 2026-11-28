const express = require('express');
const controller = require('../controllers/category.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validators = require('../validators/catalogManagement.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.COMMERCE));

/**
 * @openapi
 * /api/categories:
 *   get:
 *     tags: [Categories]
 *     summary: List categories owned by the authenticated commerce
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/PageSize' }
 *       - { $ref: '#/components/parameters/Search' }
 *       - { $ref: '#/components/parameters/SortDirection' }
 *     responses:
 *       200: { description: Paginated categories with product counts. }
 *   post:
 *     tags: [Categories]
 *     summary: Create a category
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, description]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201: { description: Category created. }
 *       409: { description: Category name already exists in this commerce. }
 */
router.get('/', validators.categoryList, validate, controller.getCategories);
router.post('/', validators.categoryBody, validate, controller.createCategory);

/**
 * @openapi
 * /api/categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Get an owned category
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Category with associated product count. }
 *       404: { description: Category not found. }
 *   put:
 *     tags: [Categories]
 *     summary: Update an owned category
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Category updated. }
 *       404: { description: Category not found. }
 *   delete:
 *     tags: [Categories]
 *     summary: Delete an empty owned category
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       204: { description: Category deleted. }
 *       409: { description: Category still contains products. }
 */
router.get('/:id', validators.categoryId, validate, controller.getCategory);
router.put(
  '/:id',
  [...validators.categoryId, ...validators.categoryBody],
  validate,
  controller.updateCategory,
);
router.delete('/:id', validators.categoryId, validate, controller.deleteCategory);

module.exports = router;
