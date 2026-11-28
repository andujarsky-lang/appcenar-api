const express = require('express');
const { body, param } = require('express-validator');
const mongoose = require('mongoose');
const controller = require('../controllers/address.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.CLIENT));

const addressBody = [
  body('label').trim().notEmpty().withMessage('Label is required.'),
  body('street').trim().notEmpty().withMessage('Street is required.'),
  body('sector').trim().notEmpty().withMessage('Sector is required.'),
  body('city').trim().notEmpty().withMessage('City is required.'),
  body('reference').trim().notEmpty().withMessage('Reference is required.'),
];

const idParam = [
  param('id').custom((value) => mongoose.isValidObjectId(value)).withMessage('Address id is invalid.'),
];

/**
 * @openapi
 * /api/addresses:
 *   get:
 *     tags: [Addresses]
 *     summary: List client addresses
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated addresses.
 *   post:
 *     tags: [Addresses]
 *     summary: Create a client address
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Address created.
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
router.get('/', controller.getAddresses);
router.post('/', addressBody, validate, controller.createAddress);

/**
 * @openapi
 * /api/addresses/{id}:
 *   get:
 *     tags: [Addresses]
 *     summary: Get a client address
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
 *         description: Address found.
 *       404:
 *         description: Address was not found.
 *   put:
 *     tags: [Addresses]
 *     summary: Update a client address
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
 *         description: Address updated.
 *       404:
 *         description: Address was not found.
 *   delete:
 *     tags: [Addresses]
 *     summary: Delete a client address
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
 *         description: Address deleted.
 *       404:
 *         description: Address was not found.
 */
router.get('/:id', [...idParam], validate, controller.getAddress);
router.put('/:id', [...idParam, ...addressBody], validate, controller.updateAddress);
router.delete('/:id', [...idParam], validate, controller.deleteAddress);

module.exports = router;