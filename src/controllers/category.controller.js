const { toCategory } = require('../mappers/category.mapper');
const categoryService = require('../services/category.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const getCategories = asyncHandler(async (request, response) => {
  const page = await categoryService.listCategories(
    request.user._id,
    request.query,
  );
  response.json(pageResponse(page.items.map(toCategory), page));
});

const getCategory = asyncHandler(async (request, response) => {
  const result = await categoryService.getCategory(
    request.user._id,
    request.params.id,
  );
  response.json({ data: toCategory(result) });
});

const createCategory = asyncHandler(async (request, response) => {
  const result = await categoryService.createCategory(
    request.user._id,
    request.body,
  );
  response.status(201).json({ data: toCategory(result) });
});

const updateCategory = asyncHandler(async (request, response) => {
  const result = await categoryService.updateCategory(
    request.user._id,
    request.params.id,
    request.body,
  );
  response.json({ data: toCategory(result) });
});

const deleteCategory = asyncHandler(async (request, response) => {
  await categoryService.deleteCategory(request.user._id, request.params.id);
  response.status(204).end();
});

module.exports = {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
};
