const { idOf } = require('./common');

const toProduct = (product) => ({
  id: idOf(product),
  name: product.name,
  description: product.description,
  price: product.price,
  image: product.image,
  isActive: product.isActive,
  category: product.category?._id
    ? { id: idOf(product.category), name: product.category.name }
    : { id: idOf(product.category) },
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
});

module.exports = {
  toProduct,
};
