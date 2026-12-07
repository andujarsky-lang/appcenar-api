const { idOf } = require('./common');

const toCatalogCommerceType = (commerceType) => ({
  id: idOf(commerceType),
  name: commerceType.name,
  icon: commerceType.icon,
});

const toCatalogCommerce = ({ commerce, isFavorite }) => ({
  id: idOf(commerce),
  name: commerce.name,
  logo: commerce.logo,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  commerceTypeId: idOf(commerce.commerceType),
  isFavorite,
});

const toCatalogProduct = (product) => ({
  id: idOf(product),
  name: product.name,
  description: product.description,
  price: product.price,
  image: product.image,
  category: product.category
    ? {
        id: idOf(product.category),
        name: product.category.name,
        description: product.category.description,
      }
    : null,
});

const toCommerceCatalog = ({ commerce, categories }) => ({
  commerce: {
    id: idOf(commerce),
    name: commerce.name,
    logo: commerce.logo,
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
  },
  categories: categories.map(({ name, products }) => ({
    name,
    products: products.map(toCatalogProduct),
  })),
});

module.exports = {
  toCatalogCommerce,
  toCatalogCommerceType,
  toCommerceCatalog,
};
