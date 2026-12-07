const { idOf } = require('./common');

const toCategory = ({ category, productCount = 0 }) => ({
  id: idOf(category),
  name: category.name,
  description: category.description,
  isActive: category.isActive,
  productCount,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

module.exports = {
  toCategory,
};
