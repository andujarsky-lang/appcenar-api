const { toOrder, toOrderSummary } = require('../mappers/order.mapper');
const orderService = require('../services/order.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const sendOrderPage = (response, page) =>
  response.json(pageResponse(page.items.map(toOrderSummary), page));

// ----- Client -----

const createOrder = asyncHandler(async (request, response) => {
  const order = await orderService.createOrder(request.user._id, request.body);
  response.status(201).json({ data: toOrder(order) });
});

const getMyOrders = asyncHandler(async (request, response) => {
  sendOrderPage(
    response,
    await orderService.listClientOrders(request.user._id, request.query),
  );
});

const getMyOrder = asyncHandler(async (request, response) => {
  const order = await orderService.getClientOrder(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toOrder(order) });
});

// ----- Commerce -----

const getCommerceOrders = asyncHandler(async (request, response) => {
  sendOrderPage(
    response,
    await orderService.listCommerceOrders(request.user._id, request.query),
  );
});

const getCommerceOrder = asyncHandler(async (request, response) => {
  const { order, canAssignDelivery } = await orderService.getCommerceOrder(
    request.user._id,
    request.params.id,
  );
  response.json({ data: { ...toOrder(order), canAssignDelivery } });
});

const assignDelivery = asyncHandler(async (request, response) => {
  const order = await orderService.assignDelivery(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toOrder(order) });
});

// ----- Delivery -----

const getDeliveryOrders = asyncHandler(async (request, response) => {
  sendOrderPage(
    response,
    await orderService.listDeliveryOrders(request.user._id, request.query),
  );
});

const getDeliveryOrder = asyncHandler(async (request, response) => {
  const { order, showAddress } = await orderService.getDeliveryOrder(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toOrder(order, { includeAddress: showAddress }) });
});

const completeOrder = asyncHandler(async (request, response) => {
  const order = await orderService.completeOrder(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toOrder(order, { includeAddress: false }) });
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
