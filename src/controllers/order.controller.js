const mongoose = require('mongoose');
const {
  Address,
  Commerce,
  Configuration,
  Order,
  Product,
  Role,
  User,
} = require('../models');
const { ORDER_STATUSES, USER_ROLES } = require('../constants/domain');
const { calculateOrderTotals } = require('../services/order.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const idOf = (value) => (value?._id || value)?.toString() || null;

const itemResponse = (item) => ({
  productId: idOf(item.product),
  name: item.name,
  image: item.image,
  unitPrice: item.unitPrice,
  quantity: item.quantity,
  lineTotal: item.lineTotal,
});

const userResponse = (user) =>
  user && user._id
    ? {
        id: idOf(user),
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      }
    : null;

const commerceResponse = (commerce) =>
  commerce && commerce._id
    ? {
        id: idOf(commerce),
        name: commerce.name,
        logo: commerce.logo,
        phone: commerce.phone,
      }
    : { id: idOf(commerce) };

const orderResponse = (order, { includeAddress = true } = {}) => ({
  id: idOf(order),
  status: order.status,
  clientId: idOf(order.client),
  commerceId: idOf(order.commerce),
  deliveryId: idOf(order.delivery),
  addressId: idOf(order.address),
  ...(order.client?._id ? { client: userResponse(order.client) } : {}),
  ...(order.delivery?._id ? { delivery: userResponse(order.delivery) } : {}),
  commerce: commerceResponse(order.commerce),
  items: order.items.map(itemResponse),
  productCount: order.items.reduce((total, item) => total + item.quantity, 0),
  subtotal: order.subtotal,
  itbisPercentage: order.itbisPercentage,
  itbisAmount: order.itbisAmount,
  total: order.total,
  ...(includeAddress ? { address: order.addressSnapshot } : {}),
  assignedAt: order.assignedAt,
  completedAt: order.completedAt,
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
});

const orderSummary = (order) => ({
  id: idOf(order),
  status: order.status,
  commerce: commerceResponse(order.commerce),
  ...(order.client?._id ? { client: userResponse(order.client) } : {}),
  ...(order.delivery?._id ? { delivery: userResponse(order.delivery) } : {}),
  total: order.total,
  productCount: order.items.reduce((total, item) => total + item.quantity, 0),
  createdAt: order.createdAt,
});

const findAuthenticatedCommerce = async (userId, session) => {
  const query = Commerce.findOne({ user: userId });
  if (session) query.session(session);
  const commerce = await query;

  if (!commerce) {
    throw new ApiError(404, 'The authenticated commerce profile was not found.');
  }

  return commerce;
};

const getOrderOr404 = async (filter, populate = []) => {
  let query = Order.findOne(filter);
  for (const entry of populate) query = query.populate(entry);
  const order = await query;

  if (!order) {
    throw new ApiError(404, 'Order was not found.');
  }

  return order;
};

const listOrders = async (request, response, filter, populate = []) => {
  const { page, pageSize } = paginationFrom(request.query);
  const finalFilter = {
    ...filter,
    ...(request.query.status ? { status: request.query.status } : {}),
  };
  let query = Order.find(finalFilter)
    .sort(
      sortFrom(
        request.query,
        ['createdAt', 'status', 'total'],
        { field: 'createdAt', direction: 'desc' },
      ),
    )
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  for (const entry of populate) query = query.populate(entry);
  const [orders, totalItems] = await Promise.all([
    query,
    Order.countDocuments(finalFilter),
  ]);

  response.json({
    data: orders.map(orderSummary),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
};

const createOrder = asyncHandler(async (request, response) => {
  const address = await Address.findOne({
    _id: request.body.addressId,
    client: request.user._id,
  }).lean();

  if (!address) {
    throw new ApiError(404, 'Address was not found for the authenticated client.');
  }

  const requestedItems = new Map(
    request.body.items.map((item) => [item.productId, item]),
  );
  const products = await Product.find({
    _id: { $in: [...requestedItems.keys()] },
    isActive: true,
  }).lean();

  if (products.length !== requestedItems.size) {
    throw new ApiError(404, 'One or more active products were not found.');
  }

  const commerceIds = new Set(products.map((product) => idOf(product.commerce)));
  if (commerceIds.size !== 1) {
    throw new ApiError(400, 'All order products must belong to the same commerce.');
  }

  const commerce = await Commerce.findById([...commerceIds][0])
    .populate('user', 'isActive')
    .lean();
  if (!commerce?.user?.isActive) {
    throw new ApiError(400, 'The selected commerce is not active.');
  }

  const configuration = await Configuration.findOne({ key: 'ITBIS' }).lean();
  const itbisPercentage = Number(configuration?.value);
  if (!configuration || !Number.isFinite(itbisPercentage)) {
    throw new ApiError(500, 'The ITBIS configuration is unavailable.');
  }

  const totals = calculateOrderTotals(
    products.map((product) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      quantity: requestedItems.get(idOf(product)).quantity,
    })),
    itbisPercentage,
  );
  const order = await Order.create({
    client: request.user._id,
    commerce: commerce._id,
    address: address._id,
    addressSnapshot: {
      label: address.label,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    ...totals,
  });

  response.status(201).json({ data: orderResponse(order) });
});

const getMyOrders = asyncHandler((request, response) =>
  listOrders(request, response, { client: request.user._id }, [
    { path: 'commerce', select: 'name logo phone' },
  ]));

const getMyOrder = asyncHandler(async (request, response) => {
  const order = await getOrderOr404(
    { _id: request.params.id, client: request.user._id },
    [
      { path: 'commerce', select: 'name logo phone' },
      { path: 'delivery', select: 'firstName lastName phone' },
    ],
  );
  response.json({ data: orderResponse(order) });
});

const getCommerceOrders = asyncHandler(async (request, response) => {
  const commerce = await findAuthenticatedCommerce(request.user._id);
  return listOrders(request, response, { commerce: commerce._id }, [
    { path: 'commerce', select: 'name logo phone' },
    { path: 'client', select: 'firstName lastName phone' },
    { path: 'delivery', select: 'firstName lastName phone' },
  ]);
});

const getCommerceOrder = asyncHandler(async (request, response) => {
  const commerce = await findAuthenticatedCommerce(request.user._id);
  const order = await getOrderOr404(
    { _id: request.params.id, commerce: commerce._id },
    [
      { path: 'commerce', select: 'name logo phone' },
      { path: 'client', select: 'firstName lastName phone' },
      { path: 'delivery', select: 'firstName lastName phone' },
    ],
  );
  response.json({
    data: {
      ...orderResponse(order),
      canAssignDelivery: order.status === ORDER_STATUSES.PENDING,
    },
  });
});

const MAX_DELIVERY_ASSIGNMENT_ATTEMPTS = 3;

const assignDelivery = asyncHandler(async (request, response) => {
  let assignedOrder;

  for (
    let attempt = 0;
    attempt < MAX_DELIVERY_ASSIGNMENT_ATTEMPTS && !assignedOrder;
    attempt += 1
  ) {
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const commerce = await findAuthenticatedCommerce(
          request.user._id,
          session,
        );
        const order = await Order.findOne({
          _id: request.params.id,
          commerce: commerce._id,
        }).session(session);

        if (!order) throw new ApiError(404, 'Order was not found.');
        if (order.status !== ORDER_STATUSES.PENDING) {
          throw new ApiError(400, 'Only pending orders can be assigned.');
        }

        // Un repartidor con un pedido en progreso no está disponible, aunque
        // el indicador isAvailable haya quedado desincronizado.
        const busyDeliveryIds = await Order.distinct('delivery', {
          status: ORDER_STATUSES.IN_PROGRESS,
          delivery: { $ne: null },
        }).session(session);

        if (busyDeliveryIds.length > 0) {
          await User.updateMany(
            { _id: { $in: busyDeliveryIds }, isAvailable: true },
            { $set: { isAvailable: false } },
            { session },
          );
        }

        const deliveryRole = await Role.findOne({
          name: USER_ROLES.DELIVERY,
        }).session(session);
        const delivery = deliveryRole
          ? await User.findOneAndUpdate(
              {
                role: deliveryRole._id,
                isActive: true,
                isAvailable: true,
                _id: { $nin: busyDeliveryIds },
              },
              { $set: { isAvailable: false } },
              {
                returnDocument: 'after',
                sort: { createdAt: 1, _id: 1 },
                session,
              },
            )
          : null;

        if (!delivery) {
          throw new ApiError(409, 'No active delivery is currently available.');
        }

        order.delivery = delivery._id;
        order.status = ORDER_STATUSES.IN_PROGRESS;
        order.assignedAt = new Date();
        await order.save({ session });
        assignedOrder = order;
      });
    } catch (error) {
      // Otra asignación simultánea pudo tomar al mismo repartidor. El índice
      // único lo detecta y se reintenta con el siguiente disponible.
      if (error?.code === 11000) {
        if (attempt + 1 >= MAX_DELIVERY_ASSIGNMENT_ATTEMPTS) {
          throw new ApiError(
            409,
            'No active delivery is currently available.',
          );
        }

        continue;
      }

      throw error;
    } finally {
      await session.endSession();
    }
  }

  if (!assignedOrder) {
    throw new ApiError(409, 'No active delivery is currently available.');
  }

  await assignedOrder.populate([
    { path: 'commerce', select: 'name logo phone' },
    { path: 'client', select: 'firstName lastName phone' },
    { path: 'delivery', select: 'firstName lastName phone' },
  ]);
  response.json({ data: orderResponse(assignedOrder) });
});

const getDeliveryOrders = asyncHandler((request, response) =>
  listOrders(request, response, { delivery: request.user._id }, [
    { path: 'commerce', select: 'name logo phone' },
    { path: 'client', select: 'firstName lastName phone' },
  ]));

const getDeliveryOrder = asyncHandler(async (request, response) => {
  const order = await getOrderOr404(
    { _id: request.params.id, delivery: request.user._id },
    [
      { path: 'commerce', select: 'name logo phone' },
      { path: 'client', select: 'firstName lastName phone' },
    ],
  );
  response.json({
    data: orderResponse(order, {
      includeAddress: order.status === ORDER_STATUSES.IN_PROGRESS,
    }),
  });
});

const completeOrder = asyncHandler(async (request, response) => {
  const session = await mongoose.startSession();
  let completedOrder;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: request.params.id,
        delivery: request.user._id,
      }).session(session);

      if (!order) throw new ApiError(404, 'Order was not found.');
      if (order.status !== ORDER_STATUSES.IN_PROGRESS) {
        throw new ApiError(400, 'Only in-progress orders can be completed.');
      }

      order.status = ORDER_STATUSES.COMPLETED;
      order.completedAt = new Date();
      await order.save({ session });
      await User.updateOne(
        { _id: request.user._id },
        { $set: { isAvailable: true } },
        { session },
      );
      completedOrder = order;
    });
  } finally {
    await session.endSession();
  }

  await completedOrder.populate([
    { path: 'commerce', select: 'name logo phone' },
    { path: 'client', select: 'firstName lastName phone' },
  ]);
  response.json({
    data: orderResponse(completedOrder, { includeAddress: false }),
  });
});

module.exports = {
  assignDelivery,
  completeOrder,
  createOrder,
  getCommerceOrder,
  getCommerceOrders,
  getDeliveryOrder,
  getDeliveryOrders,
  getMyOrder,
  getMyOrders,
};
