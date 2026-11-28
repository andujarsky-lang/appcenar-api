const { Address } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { paginationFrom, paginationMetadata, sortFrom } = require('../utils/pagination');

const publicAddress = (address) => ({
  id: address._id.toString(),
  label: address.label,
  street: address.street,
  sector: address.sector,
  city: address.city,
  reference: address.reference,
  createdAt: address.createdAt,
  updatedAt: address.updatedAt,
});

const getAddresses = asyncHandler(async (request, response) => {
  const { page, pageSize } = paginationFrom(request.query);
  const [addresses, totalItems] = await Promise.all([
    Address.find({ client: request.user._id })
      .sort(sortFrom(request.query, ['createdAt', 'label', 'city'], { field: 'createdAt', direction: 'desc' }))
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Address.countDocuments({ client: request.user._id }),
  ]);

  response.json({
    data: addresses.map(publicAddress),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getAddress = asyncHandler(async (request, response) => {
  const address = await Address.findOne({
    _id: request.params.id,
    client: request.user._id,
  }).lean();

  if (!address) {
    throw new ApiError(404, 'Address was not found.');
  }

  response.json({ data: publicAddress(address) });
});

const createAddress = asyncHandler(async (request, response) => {
  const address = await Address.create({
    client: request.user._id,
    label: request.body.label,
    street: request.body.street,
    sector: request.body.sector,
    city: request.body.city,
    reference: request.body.reference,
  });

  response.status(201).json({ data: publicAddress(address) });
});

const updateAddress = asyncHandler(async (request, response) => {
  const address = await Address.findOne({
    _id: request.params.id,
    client: request.user._id,
  });

  if (!address) {
    throw new ApiError(404, 'Address was not found.');
  }

  address.label = request.body.label;
  address.street = request.body.street;
  address.sector = request.body.sector;
  address.city = request.body.city;
  address.reference = request.body.reference;
  await address.save();

  response.json({ data: publicAddress(address) });
});

const deleteAddress = asyncHandler(async (request, response) => {
  const address = await Address.findOneAndDelete({
    _id: request.params.id,
    client: request.user._id,
  });

  if (!address) {
    throw new ApiError(404, 'Address was not found.');
  }

  response.status(204).end();
});

module.exports = {
  createAddress,
  deleteAddress,
  getAddress,
  getAddresses,
  updateAddress,
};