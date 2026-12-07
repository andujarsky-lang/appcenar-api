const {
  toAdmin,
  toClient,
  toCommerce,
  toDelivery,
  toUserStatus,
} = require('../mappers/adminUser.mapper');
const adminUserService = require('../services/adminUser.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const listWith = (list, mapper) =>
  asyncHandler(async (request, response) => {
    const page = await list(request.query);
    response.json(pageResponse(page.items.map(mapper), page));
  });

const getClients = listWith(adminUserService.listClients, toClient);
const getDeliveries = listWith(adminUserService.listDeliveries, toDelivery);
const getCommerces = listWith(adminUserService.listCommerces, toCommerce);
const getAdmins = listWith(adminUserService.listAdmins, toAdmin);

const createAdmin = asyncHandler(async (request, response) => {
  const admin = await adminUserService.createAdmin(request.body);
  response.status(201).json({ data: toAdmin(admin) });
});

const updateAdmin = asyncHandler(async (request, response) => {
  const admin = await adminUserService.updateAdmin(
    request.params.id,
    request.body,
    request.user._id,
  );
  response.json({ data: toAdmin(admin) });
});

const updateUserStatus = asyncHandler(async (request, response) => {
  const user = await adminUserService.updateUserStatus(
    request.params.id,
    request.body.isActive,
    request.user._id,
  );
  response.json({ data: toUserStatus(user) });
});

module.exports = {
  createAdmin,
  getAdmins,
  getClients,
  getCommerces,
  getDeliveries,
  updateAdmin,
  updateUserStatus,
};
