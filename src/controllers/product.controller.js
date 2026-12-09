const { toProduct } = require('../mappers/product.mapper');
const productService = require('../services/product.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const getProducts = asyncHandler(async (request, response) => {
  const page = await productService.listProducts(
    request.user._id,
    request.query,
  );
  response.json(pageResponse(page.items.map(toProduct), page));
});

const getProduct = asyncHandler(async (request, response) => {
  const product = await productService.getProduct(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toProduct(product) });
});

const createProduct = asyncHandler(async (request, response) => {
  const product = await productService.createProduct(
    request.user._id,
    request.body,
    request.file,
  );
  response.status(201).json({ data: toProduct(product) });
});

const updateProduct = asyncHandler(async (request, response) => {
  const product = await productService.updateProduct(
    request.user._id,
    request.params.id,
    request.body,
    request.file,
  );
  response.json({ data: toProduct(product) });
});

const deleteProduct = asyncHandler(async (request, response) => {
  await productService.deleteProduct(request.user._id, request.params.id);
  response.status(204).end();
});

module.exports = {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct,
};
