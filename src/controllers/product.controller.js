const { Category, Product } = require('../models');
const { findCommerceForUser } = require('../services/commerceOwnership.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeStoredFiles } = require('../utils/files');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const productResponse = (product) => ({
  id: product._id.toString(),
  name: product.name,
  description: product.description,
  price: product.price,
  image: product.image,
  isActive: product.isActive,
  category:
    product.category?._id
      ? {
          id: product.category._id.toString(),
          name: product.category.name,
        }
      : { id: product.category.toString() },
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
});

const ownedCategory = async (categoryId, commerceId) => {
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

const getProducts = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const { page, pageSize } = paginationFrom(request.query);
  const filter = { commerce: commerce._id };

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }
  if (request.query.categoryId) filter.category = request.query.categoryId;
  if (request.query.isActive !== undefined) {
    filter.isActive = request.query.isActive === 'true';
  }

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort(
        sortFrom(
          request.query,
          ['name', 'price', 'isActive', 'createdAt', 'updatedAt'],
          { field: 'createdAt', direction: 'desc' },
        ),
      )
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Product.countDocuments(filter),
  ]);

  response.json({
    data: products.map(productResponse),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getProduct = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const product = await Product.findOne({
    _id: request.params.id,
    commerce: commerce._id,
  }).populate('category', 'name');

  if (!product) throw new ApiError(404, 'Product was not found.');
  response.json({ data: productResponse(product) });
});

const createProduct = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const category = await ownedCategory(request.body.categoryId, commerce._id);
  const product = await Product.create({
    commerce: commerce._id,
    category: category._id,
    name: request.body.name,
    description: request.body.description,
    price: request.body.price,
    image: `/uploads/products/${request.file.filename}`,
  });
  product.category = category;
  response.status(201).json({ data: productResponse(product) });
});

const updateProduct = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const [product, category] = await Promise.all([
    Product.findOne({ _id: request.params.id, commerce: commerce._id }),
    ownedCategory(request.body.categoryId, commerce._id),
  ]);

  if (!product) throw new ApiError(404, 'Product was not found.');
  const previousImage = product.image;
  product.name = request.body.name;
  product.description = request.body.description;
  product.price = request.body.price;
  product.category = category._id;
  if (request.file) product.image = `/uploads/products/${request.file.filename}`;
  await product.save();
  if (request.file) await removeStoredFiles([previousImage]);
  product.category = category;
  response.json({ data: productResponse(product) });
});

const deleteProduct = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const product = await Product.findOneAndDelete({
    _id: request.params.id,
    commerce: commerce._id,
  });

  if (!product) throw new ApiError(404, 'Product was not found.');
  await removeStoredFiles([product.image]);
  response.status(204).end();
});

module.exports = {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct,
};
