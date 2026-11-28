const express = require('express');
const controller = require('../controllers/order.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createOrder,
  orderIdParam,
  orderListQuery,
} = require('../validators/order.validators');

const router = express.Router();
router.use(authenticate);

/**
 * @openapi
 * /api/orders:
 *   post:
 *     tags: [Orders]
 *     summary: Create an order as a client
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [addressId, items]
 *             properties:
 *               addressId: { type: string }
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId: { type: string }
 *                     quantity: { type: integer, minimum: 1 }
 *     responses:
 *       201: { description: Order created in Pending status. }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       404: { description: Address or product not found. }
 */
router.post(
  '/',
  authorize(USER_ROLES.CLIENT),
  createOrder,
  validate,
  controller.createOrder,
);

/**
 * @openapi
 * /api/orders/my-orders:
 *   get:
 *     tags: [Orders]
 *     summary: List the authenticated client's orders
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Paginated client orders. }
 * /api/orders/my-orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get a client order detail
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Client order detail. }
 *       404: { description: Order not found. }
 */
router.get(
  '/my-orders',
  authorize(USER_ROLES.CLIENT),
  orderListQuery,
  validate,
  controller.getMyOrders,
);
router.get(
  '/my-orders/:id',
  authorize(USER_ROLES.CLIENT),
  orderIdParam,
  validate,
  controller.getMyOrder,
);

/**
 * @openapi
 * /api/orders/commerce:
 *   get:
 *     tags: [Orders]
 *     summary: List the authenticated commerce's orders
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Paginated commerce orders. }
 * /api/orders/commerce/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get a commerce order detail
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Commerce order detail. }
 *       404: { description: Order not found. }
 */
router.get(
  '/commerce',
  authorize(USER_ROLES.COMMERCE),
  orderListQuery,
  validate,
  controller.getCommerceOrders,
);
router.get(
  '/commerce/:id',
  authorize(USER_ROLES.COMMERCE),
  orderIdParam,
  validate,
  controller.getCommerceOrder,
);

/**
 * @openapi
 * /api/orders/delivery:
 *   get:
 *     tags: [Orders]
 *     summary: List orders assigned to the authenticated delivery
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Paginated delivery orders. }
 * /api/orders/delivery/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get an assigned delivery order
 *     description: The address is returned only while the order is InProgress.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Delivery order detail. }
 *       404: { description: Order not found. }
 */
router.get(
  '/delivery',
  authorize(USER_ROLES.DELIVERY),
  orderListQuery,
  validate,
  controller.getDeliveryOrders,
);
router.get(
  '/delivery/:id',
  authorize(USER_ROLES.DELIVERY),
  orderIdParam,
  validate,
  controller.getDeliveryOrder,
);

/**
 * @openapi
 * /api/orders/{id}/assign-delivery:
 *   patch:
 *     tags: [Orders]
 *     summary: Assign the first available delivery
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Delivery assigned and order moved to InProgress. }
 *       400: { description: Order is not Pending. }
 *       404: { description: Order not found. }
 *       409: { description: No active delivery is available. }
 */
router.patch(
  '/:id/assign-delivery',
  authorize(USER_ROLES.COMMERCE),
  orderIdParam,
  validate,
  controller.assignDelivery,
);

/**
 * @openapi
 * /api/orders/{id}/complete:
 *   patch:
 *     tags: [Orders]
 *     summary: Complete an assigned order
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Order completed and delivery made available. }
 *       400: { description: Order is not InProgress. }
 *       404: { description: Order not found. }
 */
router.patch(
  '/:id/complete',
  authorize(USER_ROLES.DELIVERY),
  orderIdParam,
  validate,
  controller.completeOrder,
);

module.exports = router;
