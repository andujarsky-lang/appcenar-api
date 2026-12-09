const express = require('express');
const { uploader } = require('../config/upload');
const controller = require('../controllers/product.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateImage = require('../middlewares/validateImage');
const validators = require('../validators/catalogManagement.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.COMMERCE));

/**
 * @openapi
 * /api/products:
 *   get:
 *     tags: [Products]
 *     summary: List products owned by the authenticated commerce
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/PageSize' }
 *       - { $ref: '#/components/parameters/Search' }
 *       - { $ref: '#/components/parameters/SortDirection' }
 *     responses:
 *       200: { description: Paginated products. }
 *   post:
 *     tags: [Products]
 *     summary: Create a product
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, description, price, categoryId, image]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number, minimum: 0 }
 *               categoryId: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: Product created. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 */
router.get('/', validators.productList, validate, controller.getProducts);
router.post(
  '/',
  uploader('products').single('image'),
  validateImage,
  validators.productCreate,
  validate,
  controller.createProduct,
);

/**
 * @openapi
 * /api/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get an owned product
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Product detail. }
 *       404: { description: Product not found. }
 *   put:
 *     tags: [Products]
 *     summary: Update an owned product
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, description, price, categoryId]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number, minimum: 0 }
 *               categoryId: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: Product updated. }
 *       404: { description: Product not found. }
 *   delete:
 *     tags: [Products]
 *     summary: Delete an owned product
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       204: { description: Product deleted. }
 *       404: { description: Product not found. }
 */
router.get('/:id', validators.productId, validate, controller.getProduct);
router.put(
  '/:id',
  uploader('products').single('image'),
  validateImage,
  [...validators.productId, ...validators.productBody],
  validate,
  controller.updateProduct,
);
router.delete('/:id', validators.productId, validate, controller.deleteProduct);

module.exports = router;
