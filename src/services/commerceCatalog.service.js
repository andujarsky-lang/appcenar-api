const { USER_ROLES } = require('../constants/domain');
const {
  Commerce,
  CommerceType,
  Favorite,
  Product,
  Role,
  User,
} = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage, searchRegex } = require('../utils/pagination');

const UNCATEGORIZED = 'Uncategorized';

// A commerce is only visible while its Commerce user is active.
const activeCommerceOwnerIds = async () => {
  const role = await Role.findOne({ name: USER_ROLES.COMMERCE })
    .select('_id')
    .lean();

  if (!role) {
    return [];
  }

  return User.find({ role: role._id, isActive: true }).distinct('_id');
};

const favoriteCommerceIdsOf = async (clientId, commerceIds) => {
  const favorites = await Favorite.find({
    client: clientId,
    commerce: { $in: commerceIds },
  })
    .select('commerce')
    .lean();

  return new Set(favorites.map((favorite) => favorite.commerce.toString()));
};

/** Active commerce types shown on the client home. */
const listActiveCommerceTypes = (query) => {
  const search = searchRegex(query.search);

  return findPage(CommerceType, {
    filter: {
      isActive: true,
      ...(search ? { $or: [{ name: search }, { description: search }] } : {}),
    },
    query,
    sortableFields: ['name', 'createdAt'],
    defaultSort: { field: 'name', direction: 'asc' },
  });
};

/** Active commerces of a type, searchable by name, flagged as favorites. */
const listCommercesByType = async (clientId, query) => {
  if (!query.commerceTypeId) {
    throw new ApiError(400, 'Commerce type is required.');
  }

  const commerceTypeExists = await CommerceType.exists({
    _id: query.commerceTypeId,
    isActive: true,
  });

  if (!commerceTypeExists) {
    throw new ApiError(404, 'Commerce type was not found.');
  }

  const search = searchRegex(query.search);
  const page = await findPage(Commerce, {
    filter: {
      commerceType: query.commerceTypeId,
      user: { $in: await activeCommerceOwnerIds() },
      ...(search ? { name: search } : {}),
    },
    query,
    sortableFields: ['name', 'createdAt'],
    defaultSort: { field: 'name', direction: 'asc' },
    populate: [{ path: 'commerceType', select: 'name icon' }],
  });
  const favoriteIds = await favoriteCommerceIdsOf(
    clientId,
    page.items.map((commerce) => commerce._id),
  );

  return {
    ...page,
    items: page.items.map((commerce) => ({
      commerce,
      isFavorite: favoriteIds.has(commerce._id.toString()),
    })),
  };
};

const groupByCategory = (products) => {
  const groups = new Map();

  products.forEach((product) => {
    const name = product.category?.name || UNCATEGORIZED;

    if (!groups.has(name)) {
      groups.set(name, []);
    }

    groups.get(name).push(product);
  });

  return [...groups.entries()].map(([name, items]) => ({
    name,
    products: items,
  }));
};

/** Catalog grouped by category: only active products of an active commerce. */
const getCommerceCatalog = async (commerceId) => {
  const commerce = await Commerce.findById(commerceId)
    .populate('commerceType', 'name icon')
    .lean();
  const ownerIsActive =
    commerce && (await User.exists({ _id: commerce.user, isActive: true }));

  if (!ownerIsActive) {
    throw new ApiError(404, 'Commerce was not found.');
  }

  const products = await Product.find({
    commerce: commerce._id,
    isActive: true,
  })
    .populate('category', 'name description isActive')
    .sort({ 'category.name': 1, name: 1 })
    .lean();

  return { commerce, categories: groupByCategory(products) };
};

module.exports = {
  getCommerceCatalog,
  listActiveCommerceTypes,
  listCommercesByType,
};
