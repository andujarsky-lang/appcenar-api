const { Category, Product } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage, searchRegex } = require('../utils/pagination');
const { findCommerceForUser } = require('./commerceOwnership.service');

const notFound = () => new ApiError(404, 'Category was not found.');

const productCountsByCategory = async (categoryIds) => {
  const counts = await Product.aggregate([
    { $match: { category: { $in: categoryIds } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  return new Map(counts.map((item) => [item._id.toString(), item.count]));
};

// A commerce can only manage its own categories.
const findOwnedCategory = async (userId, categoryId) => {
  const commerce = await findCommerceForUser(userId);
  const category = await Category.findOne({
    _id: categoryId,
    commerce: commerce._id,
  });

  if (!category) {
    throw notFound();
  }

  return category;
};

const withProductCount = async (category) => ({
  category,
  productCount: await Product.countDocuments({ category: category._id }),
});

const listCategories = async (userId, query) => {
  const commerce = await findCommerceForUser(userId);
  const filter = { commerce: commerce._id };
  const search = searchRegex(query.search);

  if (search) {
    filter.$or = [{ name: search }, { description: search }];
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }

  const page = await findPage(Category, {
    filter,
    query,
    sortableFields: ['name', 'isActive', 'createdAt', 'updatedAt'],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });
  const counts = await productCountsByCategory(
    page.items.map((category) => category._id),
  );

  return {
    ...page,
    items: page.items.map((category) => ({
      category,
      productCount: counts.get(category._id.toString()) || 0,
    })),
  };
};

const getCategory = async (userId, categoryId) =>
  withProductCount(await findOwnedCategory(userId, categoryId));

const createCategory = async (userId, data) => {
  const commerce = await findCommerceForUser(userId);
  const category = await Category.create({
    commerce: commerce._id,
    name: data.name,
    description: data.description,
  });

  return { category, productCount: 0 };
};

const updateCategory = async (userId, categoryId, data) => {
  const category = await findOwnedCategory(userId, categoryId);
  category.name = data.name;
  category.description = data.description;
  await category.save();

  return withProductCount(category);
};

// Products belong to a category, so a category with products is kept.
const deleteCategory = async (userId, categoryId) => {
  const category = await findOwnedCategory(userId, categoryId);

  if (await Product.exists({ category: category._id })) {
    throw new ApiError(
      409,
      'Category cannot be deleted while it contains products.',
    );
  }

  await category.deleteOne();
};

module.exports = {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
};
