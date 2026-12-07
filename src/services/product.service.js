const { Category, Product } = require('../models');
const ApiError = require('../utils/ApiError');
const { removeStoredFiles, storedPathFor } = require('../utils/files');
const { findPage, searchRegex } = require('../utils/pagination');
const { findCommerceForUser } = require('./commerceOwnership.service');

const notFound = () => new ApiError(404, 'Product was not found.');

// The category must belong to the authenticated commerce.
const findOwnedCategory = async (categoryId, commerceId) => {
  const category = await Category.findOne({
    _id: categoryId,
    commerce: commerceId,
  });

  if (!category) {
    throw new ApiError(
      400,
      'Category does not belong to the authenticated commerce.',
    );
  }

  return category;
};

const listProducts = async (userId, query) => {
  const commerce = await findCommerceForUser(userId);
  const filter = { commerce: commerce._id };
  const search = searchRegex(query.search);

  if (search) {
    filter.$or = [{ name: search }, { description: search }];
  }

  if (query.categoryId) {
    filter.category = query.categoryId;
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }

  return findPage(Product, {
    filter,
    query,
    sortableFields: ['name', 'price', 'isActive', 'createdAt', 'updatedAt'],
    defaultSort: { field: 'createdAt', direction: 'desc' },
    populate: [{ path: 'category', select: 'name' }],
    lean: false,
  });
};

const getProduct = async (userId, productId) => {
  const commerce = await findCommerceForUser(userId);
  const product = await Product.findOne({
    _id: productId,
    commerce: commerce._id,
  }).populate('category', 'name');

  if (!product) {
    throw notFound();
  }

  return product;
};

const createProduct = async (userId, data, imageFile) => {
  const commerce = await findCommerceForUser(userId);
  const category = await findOwnedCategory(data.categoryId, commerce._id);
  const product = await Product.create({
    commerce: commerce._id,
    category: category._id,
    name: data.name,
    description: data.description,
    price: data.price,
    image: storedPathFor('products', imageFile),
  });
  product.category = category;

  return product;
};

/** The image is optional when editing; the old file is removed if replaced. */
const updateProduct = async (userId, productId, data, imageFile) => {
  const commerce = await findCommerceForUser(userId);
  const [product, category] = await Promise.all([
    Product.findOne({ _id: productId, commerce: commerce._id }),
    findOwnedCategory(data.categoryId, commerce._id),
  ]);

  if (!product) {
    throw notFound();
  }

  const previousImage = product.image;
  product.name = data.name;
  product.description = data.description;
  product.price = data.price;
  product.category = category._id;

  if (imageFile) {
    product.image = storedPathFor('products', imageFile);
  }

  await product.save();

  if (imageFile) {
    await removeStoredFiles([previousImage]);
  }

  product.category = category;

  return product;
};

const deleteProduct = async (userId, productId) => {
  const commerce = await findCommerceForUser(userId);
  const product = await Product.findOneAndDelete({
    _id: productId,
    commerce: commerce._id,
  });

  if (!product) {
    throw notFound();
  }

  await removeStoredFiles([product.image]);
};

module.exports = {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
};
