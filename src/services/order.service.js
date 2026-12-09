const mongoose = require('mongoose');
const { ORDER_STATUSES, USER_ROLES } = require('../constants/domain');
const { Address, Commerce, Order, Product, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage } = require('../utils/pagination');
const { findCommerceForUser } = require('./commerceOwnership.service');
const { getItbisPercentage } = require('./configuration.service');
const { findRoleByName } = require('./role.service');

const MAX_DELIVERY_ASSIGNMENT_ATTEMPTS = 3;
const COMMERCE = { path: 'commerce', select: 'name logo phone' };
const CLIENT = { path: 'client', select: 'firstName lastName phone' };
const DELIVERY = { path: 'delivery', select: 'firstName lastName phone' };

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/** subtotal = sum(price * quantity); total = subtotal + ITBIS. */
const calculateOrderTotals = (items, itbisPercentage) => {
  const orderItems = items.map((item) => ({
    ...item,
    unitPrice: roundMoney(item.unitPrice),
    lineTotal: roundMoney(item.unitPrice * item.quantity),
  }));
  const subtotal = roundMoney(
    orderItems.reduce((total, item) => total + item.lineTotal, 0),
  );
  const itbisAmount = roundMoney(subtotal * (itbisPercentage / 100));

  return {
    items: orderItems,
    subtotal,
    itbisPercentage,
    itbisAmount,
    total: roundMoney(subtotal + itbisAmount),
  };
};

const noDeliveryAvailable = () =>
  new ApiError(409, 'No active delivery is currently available.');

const findOrderOr404 = async (filter, populate) => {
  const order = await Order.findOne(filter).populate(populate);

  if (!order) {
    throw new ApiError(404, 'Order was not found.');
  }

  return order;
};

const listOrders = (filter, query, populate) =>
  findPage(Order, {
    filter: { ...filter, ...(query.status ? { status: query.status } : {}) },
    query,
    sortableFields: ['createdAt', 'status', 'total'],
    // Most recent orders first.
    defaultSort: { field: 'createdAt', direction: 'desc' },
    populate,
    lean: false,
  });

const findClientAddress = async (clientId, addressId) => {
  const address = await Address.findOne({
    _id: addressId,
    client: clientId,
  }).lean();

  if (!address) {
    throw new ApiError(
      404,
      'Address was not found for the authenticated client.',
    );
  }

  return address;
};

// Every product must exist, be active and belong to the same commerce.
const findOrderProducts = async (productIds) => {
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();

  if (products.length !== productIds.length) {
    throw new ApiError(404, 'One or more active products were not found.');
  }

  const commerceIds = new Set(
    products.map((product) => product.commerce.toString()),
  );

  if (commerceIds.size !== 1) {
    throw new ApiError(
      400,
      'All order products must belong to the same commerce.',
    );
  }

  return { products, commerceId: [...commerceIds][0] };
};

const findActiveCommerce = async (commerceId) => {
  const commerce = await Commerce.findById(commerceId)
    .populate('user', 'isActive')
    .lean();

  if (!commerce?.user?.isActive) {
    throw new ApiError(400, 'The selected commerce is not active.');
  }

  return commerce;
};

/** Creates a Pending order; totals are always calculated on the server. */
const createOrder = async (clientId, { addressId, items }) => {
  const address = await findClientAddress(clientId, addressId);
  const quantityByProduct = new Map(
    items.map((item) => [item.productId, item.quantity]),
  );
  const { products, commerceId } = await findOrderProducts([
    ...quantityByProduct.keys(),
  ]);
  const commerce = await findActiveCommerce(commerceId);
  const totals = calculateOrderTotals(
    products.map((product) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      quantity: quantityByProduct.get(product._id.toString()),
    })),
    await getItbisPercentage(),
  );

  return Order.create({
    client: clientId,
    commerce: commerce._id,
    address: address._id,
    addressSnapshot: {
      label: address.label,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    status: ORDER_STATUSES.PENDING,
    ...totals,
  });
};

const listClientOrders = (clientId, query) =>
  listOrders({ client: clientId }, query, [COMMERCE]);

const getClientOrder = (clientId, orderId) =>
  findOrderOr404({ _id: orderId, client: clientId }, [COMMERCE, DELIVERY]);

const listCommerceOrders = async (userId, query) => {
  const commerce = await findCommerceForUser(userId);

  return listOrders({ commerce: commerce._id }, query, [
    COMMERCE,
    CLIENT,
    DELIVERY,
  ]);
};

/** Commerce order detail, flagging whether a delivery can be assigned. */
const getCommerceOrder = async (userId, orderId) => {
  const commerce = await findCommerceForUser(userId);
  const order = await findOrderOr404(
    { _id: orderId, commerce: commerce._id },
    [COMMERCE, CLIENT, DELIVERY],
  );

  return {
    order,
    canAssignDelivery: order.status === ORDER_STATUSES.PENDING,
  };
};

// A delivery with an InProgress order is busy even if its isAvailable flag
// got out of sync, so those flags are corrected first.
const busyDeliveryIds = async (session) => {
  const ids = await Order.distinct('delivery', {
    status: ORDER_STATUSES.IN_PROGRESS,
    delivery: { $ne: null },
  }).session(session);

  if (ids.length > 0) {
    await User.updateMany(
      { _id: { $in: ids }, isAvailable: true },
      { $set: { isAvailable: false } },
      { session },
    );
  }

  return ids;
};

// Takes the first active and available delivery and marks it as busy.
const takeAvailableDelivery = async (session) => {
  const role = await findRoleByName(USER_ROLES.DELIVERY, session);
  const excludedIds = await busyDeliveryIds(session);

  return User.findOneAndUpdate(
    {
      role: role._id,
      isActive: true,
      isAvailable: true,
      _id: { $nin: excludedIds },
    },
    { $set: { isAvailable: false } },
    { returnDocument: 'after', sort: { createdAt: 1, _id: 1 }, session },
  );
};

const assignInTransaction = async (userId, orderId) => {
  const session = await mongoose.startSession();
  let assignedOrder;

  try {
    await session.withTransaction(async () => {
      const commerce = await Commerce.findOne({ user: userId }).session(
        session,
      );

      if (!commerce) {
        throw new ApiError(
          404,
          'The authenticated commerce profile was not found.',
        );
      }

      // Only the commerce that owns the order can assign it.
      const order = await Order.findOne({
        _id: orderId,
        commerce: commerce._id,
      }).session(session);

      if (!order) {
        throw new ApiError(404, 'Order was not found.');
      }

      if (order.status !== ORDER_STATUSES.PENDING) {
        throw new ApiError(400, 'Only pending orders can be assigned.');
      }

      const delivery = await takeAvailableDelivery(session);

      if (!delivery) {
        throw noDeliveryAvailable();
      }

      order.delivery = delivery._id;
      order.status = ORDER_STATUSES.IN_PROGRESS;
      order.assignedAt = new Date();
      await order.save({ session });
      assignedOrder = order;
    });
  } finally {
    await session.endSession();
  }

  return assignedOrder;
};

/**
 * Assigns the first available delivery: the order becomes InProgress and the
 * delivery becomes busy. Retries when a concurrent assignment took the same
 * delivery (detected by the unique index on InProgress orders).
 */
const assignDelivery = async (userId, orderId) => {
  for (let attempt = 1; attempt <= MAX_DELIVERY_ASSIGNMENT_ATTEMPTS; attempt += 1) {
    try {
      const order = await assignInTransaction(userId, orderId);

      return order.populate([COMMERCE, CLIENT, DELIVERY]);
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }
    }
  }

  throw noDeliveryAvailable();
};

const listDeliveryOrders = (deliveryId, query) =>
  listOrders({ delivery: deliveryId }, query, [COMMERCE, CLIENT]);

/** The delivery only sees the address while the order is InProgress. */
const getDeliveryOrder = async (deliveryId, orderId) => {
  const order = await findOrderOr404(
    { _id: orderId, delivery: deliveryId },
    [COMMERCE, CLIENT],
  );

  return {
    order,
    showAddress: order.status === ORDER_STATUSES.IN_PROGRESS,
  };
};

/** Completes an InProgress order and frees the delivery. */
const completeOrder = async (deliveryId, orderId) => {
  const session = await mongoose.startSession();
  let completedOrder;

  try {
    await session.withTransaction(async () => {
      // Only the assigned delivery can complete the order.
      const order = await Order.findOne({
        _id: orderId,
        delivery: deliveryId,
      }).session(session);

      if (!order) {
        throw new ApiError(404, 'Order was not found.');
      }

      if (order.status !== ORDER_STATUSES.IN_PROGRESS) {
        throw new ApiError(400, 'Only in-progress orders can be completed.');
      }

      order.status = ORDER_STATUSES.COMPLETED;
      order.completedAt = new Date();
      await order.save({ session });
      await User.updateOne(
        { _id: deliveryId },
        { $set: { isAvailable: true } },
        { session },
      );
      completedOrder = order;
    });
  } finally {
    await session.endSession();
  }

  return completedOrder.populate([COMMERCE, CLIENT]);
};

module.exports = {
  assignDelivery,
  calculateOrderTotals,
  completeOrder,
  createOrder,
  getClientOrder,
  getCommerceOrder,
  getDeliveryOrder,
  listClientOrders,
  listCommerceOrders,
  listDeliveryOrders,
  roundMoney,
};
