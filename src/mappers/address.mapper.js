const { idOf } = require('./common');

const toAddress = (address) => ({
  id: idOf(address),
  label: address.label,
  street: address.street,
  sector: address.sector,
  city: address.city,
  reference: address.reference,
  createdAt: address.createdAt,
  updatedAt: address.updatedAt,
});

module.exports = {
  toAddress,
};
