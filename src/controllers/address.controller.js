const { toAddress } = require('../mappers/address.mapper');
const addressService = require('../services/address.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const getAddresses = asyncHandler(async (request, response) => {
  const page = await addressService.listAddresses(
    request.user._id,
    request.query,
  );
  response.json(pageResponse(page.items.map(toAddress), page));
});

const getAddress = asyncHandler(async (request, response) => {
  const address = await addressService.getAddress(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toAddress(address) });
});

const createAddress = asyncHandler(async (request, response) => {
  const address = await addressService.createAddress(
    request.user._id,
    request.body,
  );
  response.status(201).json({ data: toAddress(address) });
});

const updateAddress = asyncHandler(async (request, response) => {
  const address = await addressService.updateAddress(
    request.user._id,
    request.params.id,
    request.body,
  );
  response.json({ data: toAddress(address) });
});

const deleteAddress = asyncHandler(async (request, response) => {
  await addressService.deleteAddress(request.user._id, request.params.id);
  response.status(204).end();
});

module.exports = {
  createAddress,
  deleteAddress,
  getAddress,
  getAddresses,
  updateAddress,
};
