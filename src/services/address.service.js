const { Address } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage } = require('../utils/pagination');

const ADDRESS_FIELDS = ['label', 'street', 'sector', 'city', 'reference'];

const pickAddressFields = (data) =>
  Object.fromEntries(ADDRESS_FIELDS.map((field) => [field, data[field]]));

const notFound = () => new ApiError(404, 'Address was not found.');

const listAddresses = (clientId, query) =>
  findPage(Address, {
    filter: { client: clientId },
    query,
    sortableFields: ['createdAt', 'label', 'city'],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });

// Clients can only read or change their own addresses.
const getAddress = async (clientId, addressId) => {
  const address = await Address.findOne({
    _id: addressId,
    client: clientId,
  }).lean();

  if (!address) {
    throw notFound();
  }

  return address;
};

const createAddress = (clientId, data) =>
  Address.create({ client: clientId, ...pickAddressFields(data) });

const updateAddress = async (clientId, addressId, data) => {
  const address = await Address.findOne({ _id: addressId, client: clientId });

  if (!address) {
    throw notFound();
  }

  Object.assign(address, pickAddressFields(data));
  await address.save();

  return address;
};

const deleteAddress = async (clientId, addressId) => {
  const address = await Address.findOneAndDelete({
    _id: addressId,
    client: clientId,
  });

  if (!address) {
    throw notFound();
  }
};

module.exports = {
  createAddress,
  deleteAddress,
  getAddress,
  listAddresses,
  updateAddress,
};
