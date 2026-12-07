const { idOf } = require('./common');

const toCommerceType = (commerceType) => ({
  id: idOf(commerceType),
  name: commerceType.name,
  description: commerceType.description,
  icon: commerceType.icon,
  isActive: commerceType.isActive,
  createdAt: commerceType.createdAt,
  updatedAt: commerceType.updatedAt,
});

module.exports = {
  toCommerceType,
};
