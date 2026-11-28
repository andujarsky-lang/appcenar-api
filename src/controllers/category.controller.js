const { Category, Product } = require('../models');
const { findCommerceForUser } = require('../services/commerceOwnership.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const categoryResponse = (category, productCount = 0) => ({
  id: category._id.toString(),
  name: category.name,
  description: category.description,
  isActive: category.isActive,
  productCount,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const getCategories = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const { page, pageSize } = paginationFrom(request.query);
  const filter = { commerce: commerce._id };

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }
  if (request.query.isActive !== undefined) {
    filter.isActive = request.query.isActive === 'true';
  }

  const [categories, totalItems] = await Promise.all([
    Category.find(filter)
      .sort(
        sortFrom(
          request.query,
          ['name', 'isActive', 'createdAt', 'updatedAt'],
          { field: 'createdAt', direction: 'desc' },
        ),
      )
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Category.countDocuments(filter),
  ]);
  const counts = await Product.aggregate([
    { $match: { category: { $in: categories.map((item) => item._id) } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countByCategory = new Map(
    counts.map((item) => [item._id.toString(), item.count]),
  );

  response.json({
    data: categories.map((category) =>
      categoryResponse(category, countByCategory.get(category._id.toString()) || 0),
    ),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getCategory = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const category = await Category.findOne({
    _id: request.params.id,
    commerce: commerce._id,
  }).lean();

  if (!category) throw new ApiError(404, 'Category was not found.');
  const productCount = await Product.countDocuments({ category: category._id });
  response.json({ data: categoryResponse(category, productCount) });
});

const createCategory = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const category = await Category.create({
    commerce: commerce._id,
    name: request.body.name,
    description: request.body.description,
  });
  response.status(201).json({ data: categoryResponse(category) });
});

const updateCategory = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const category = await Category.findOne({
    _id: request.params.id,
    commerce: commerce._id,
  });

  if (!category) throw new ApiError(404, 'Category was not found.');
  category.name = request.body.name;
  category.description = request.body.description;
  await category.save();
  const productCount = await Product.countDocuments({ category: category._id });
  response.json({ data: categoryResponse(category, productCount) });
});

const deleteCategory = asyncHandler(async (request, response) => {
  const commerce = await findCommerceForUser(request.user._id);
  const category = await Category.findOne({
    _id: request.params.id,
    commerce: commerce._id,
  });

  if (!category) throw new ApiError(404, 'Category was not found.');
  if (await Product.exists({ category: category._id })) {
    throw new ApiError(
      409,
      'Category cannot be deleted while it contains products.',
    );
  }

  await category.deleteOne();
  response.status(204).end();
});

module.exports = {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
};
