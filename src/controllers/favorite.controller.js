const { Commerce, Favorite } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const favoriteResponse = (favorite) => ({
  id: favorite._id.toString(),
  commerce: {
    id: favorite.commerce._id.toString(),
    name: favorite.commerce.name,
    description: favorite.commerce.description,
    phone: favorite.commerce.phone,
    openingTime: favorite.commerce.openingTime,
    closingTime: favorite.commerce.closingTime,
    logo: favorite.commerce.logo,
  },
  createdAt: favorite.createdAt,
});

const getFavorites = asyncHandler(async (request, response) => {
  const { page, pageSize } = paginationFrom(request.query);
  const filter = { client: request.user._id };

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    const commerceIds = await Commerce.find({
      $or: [{ name: search }, { description: search }],
    }).distinct('_id');
    filter.commerce = { $in: commerceIds };
  }

  const [favorites, totalItems] = await Promise.all([
    Favorite.find(filter)
      .populate('commerce', 'name description phone openingTime closingTime logo')
      .sort(
        sortFrom(request.query, ['createdAt'], {
          field: 'createdAt',
          direction: 'desc',
        }),
      )
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Favorite.countDocuments(filter),
  ]);

  response.json({
    data: favorites.map(favoriteResponse),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const addFavorite = asyncHandler(async (request, response) => {
  const commerce = await Commerce.findById(request.body.commerceId).populate(
    'user',
    'isActive',
  );

  if (!commerce) {
    throw new ApiError(404, 'Commerce was not found.');
  }
  if (!commerce.user?.isActive) {
    throw new ApiError(400, 'Only active commerces can be added as favorites.');
  }

  const existing = await Favorite.exists({
    client: request.user._id,
    commerce: commerce._id,
  });
  if (existing) {
    throw new ApiError(409, 'Commerce is already in your favorites.');
  }

  const favorite = await Favorite.create({
    client: request.user._id,
    commerce: commerce._id,
  });
  favorite.commerce = commerce;
  response.status(201).json({ data: favoriteResponse(favorite) });
});

const removeFavorite = asyncHandler(async (request, response) => {
  const favorite = await Favorite.findOneAndDelete({
    client: request.user._id,
    commerce: request.params.commerceId,
  });

  if (!favorite) {
    throw new ApiError(404, 'Favorite was not found.');
  }

  response.status(204).end();
});

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
};
