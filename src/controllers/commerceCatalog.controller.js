const { Commerce, CommerceType, Product, Role, User } = require('../models');
const { Favorite } = require('../models');
const { USER_ROLES } = require('../constants/domain');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, paginationFrom, paginationMetadata, sortFrom } = require('../utils/pagination');

// Los comercios solo son visibles si su usuario Commerce sigue activo.
const activeCommerceOwnerIds = async () => {
  const role = await Role.findOne({ name: USER_ROLES.COMMERCE })
    .select('_id')
    .lean();

  if (!role) {
    return [];
  }

  const owners = await User.find({ role: role._id, isActive: true })
    .select('_id')
    .lean();

  return owners.map((owner) => owner._id);
};

const publicCommerceType = (commerceType) => ({
  id: commerceType._id.toString(),
  name: commerceType.name,
  icon: commerceType.icon,
});

const publicCommerce = (commerce, isFavorite) => ({
  id: commerce._id.toString(),
  name: commerce.name,
  logo: commerce.logo,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  commerceTypeId: commerce.commerceType._id
    ? commerce.commerceType._id.toString()
    : commerce.commerceType.toString(),
  isFavorite,
});

const getCommerceTypes = asyncHandler(async (request, response) => {
  const { page, pageSize } = paginationFrom(request.query);
  const filter = { isActive: true };

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }

  const [commerceTypes, totalItems] = await Promise.all([
    CommerceType.find(filter)
      .sort(sortFrom(request.query, ['name', 'createdAt'], { field: 'name', direction: 'asc' }))
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    CommerceType.countDocuments(filter),
  ]);

  response.json({
    data: commerceTypes.map(publicCommerceType),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getCommercesByType = asyncHandler(async (request, response) => {
  const commerceTypeId = request.query.commerceTypeId;
  if (!commerceTypeId) {
    throw new ApiError(400, 'Commerce type is required.');
  }

  const commerceType = await CommerceType.findOne({
    _id: commerceTypeId,
    isActive: true,
  }).lean();

  if (!commerceType) {
    throw new ApiError(404, 'Commerce type was not found.');
  }

  const { page, pageSize } = paginationFrom(request.query);
  const nameFilter = request.query.search
    ? new RegExp(escapeRegex(request.query.search.trim()), 'i')
    : null;
  const baseFilter = {
    commerceType: commerceTypeId,
    user: { $in: await activeCommerceOwnerIds() },
    ...(nameFilter ? { name: nameFilter } : {}),
  };

  const [commerces, totalItems] = await Promise.all([
    Commerce.find(baseFilter)
      .populate('commerceType', 'name icon')
      .sort(sortFrom(request.query, ['name', 'createdAt'], { field: 'name', direction: 'asc' }))
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Commerce.countDocuments(baseFilter),
  ]);

  const favoriteCommerceIds = new Set(
    (await Favorite.find({
      client: request.user._id,
      commerce: { $in: commerces.map((item) => item._id) },
    })
      .select('commerce')
      .lean()).map((item) => item.commerce.toString()),
  );

  response.json({
    data: commerces.map((commerce) =>
      publicCommerce(commerce, favoriteCommerceIds.has(commerce._id.toString())),
    ),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getCommerceCatalog = asyncHandler(async (request, response) => {
  const commerce = await Commerce.findOne({
    _id: request.params.commerceId,
  })
    .populate('commerceType', 'name icon')
    .lean();

  if (!commerce) {
    throw new ApiError(404, 'Commerce was not found.');
  }

  const ownerIsActive = await User.exists({
    _id: commerce.user,
    isActive: true,
  });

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

  const grouped = new Map();
  products.forEach((product) => {
    const categoryName = product.category?.name || 'Uncategorized';
    if (!grouped.has(categoryName)) {
      grouped.set(categoryName, []);
    }
    grouped.get(categoryName).push({
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      image: product.image,
      category: product.category
        ? {
            id: product.category._id.toString(),
            name: product.category.name,
            description: product.category.description,
          }
        : null,
    });
  });

  response.json({
    data: {
      commerce: {
        id: commerce._id.toString(),
        name: commerce.name,
        logo: commerce.logo,
        phone: commerce.phone,
        openingTime: commerce.openingTime,
        closingTime: commerce.closingTime,
      },
      categories: [...grouped.entries()].map(([name, items]) => ({
        name,
        products: items,
      })),
    },
  });
});

module.exports = {
  getCommerceCatalog,
  getCommerceTypes,
  getCommercesByType,
};