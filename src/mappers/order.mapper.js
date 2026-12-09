const { idOf } = require('./common');

const productCountOf = (order) =>
  order.items.reduce((total, item) => total + item.quantity, 0);

const toItem = (item) => ({
  productId: idOf(item.product),
  name: item.name,
  image: item.image,
  unitPrice: item.unitPrice,
  quantity: item.quantity,
  lineTotal: item.lineTotal,
});

const toPerson = (user) =>
  user && user._id
    ? {
        id: idOf(user),
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      }
    : null;

const toOrderCommerce = (commerce) =>
  commerce && commerce._id
    ? {
        id: idOf(commerce),
        name: commerce.name,
        logo: commerce.logo,
        phone: commerce.phone,
      }
    : { id: idOf(commerce) };

const populatedPeople = (order) => ({
  ...(order.client?._id ? { client: toPerson(order.client) } : {}),
  ...(order.delivery?._id ? { delivery: toPerson(order.delivery) } : {}),
});

const toOrder = (order, { includeAddress = true } = {}) => ({
  id: idOf(order),
  status: order.status,
  clientId: idOf(order.client),
  commerceId: idOf(order.commerce),
  deliveryId: idOf(order.delivery),
  addressId: idOf(order.address),
  ...populatedPeople(order),
  commerce: toOrderCommerce(order.commerce),
  items: order.items.map(toItem),
  productCount: productCountOf(order),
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

const toOrderSummary = (order) => ({
  id: idOf(order),
  status: order.status,
  commerce: toOrderCommerce(order.commerce),
  ...populatedPeople(order),
  total: order.total,
  productCount: productCountOf(order),
  createdAt: order.createdAt,
});

module.exports = {
  toOrder,
  toOrderSummary,
};
