const { Commerce, Favorite } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage, searchRegex } = require('../utils/pagination');

const COMMERCE_FIELDS = 'name description phone openingTime closingTime logo';

const listFavorites = async (clientId, query) => {
  const filter = { client: clientId };
  const search = searchRegex(query.search);

  if (search) {
    filter.commerce = {
      $in: await Commerce.find({
        $or: [{ name: search }, { description: search }],
      }).distinct('_id'),
    };
  }

  return findPage(Favorite, {
    filter,
    query,
    sortableFields: ['createdAt'],
    defaultSort: { field: 'createdAt', direction: 'desc' },
    populate: [{ path: 'commerce', select: COMMERCE_FIELDS }],
    lean: false,
  });
};

/** Only existing, active commerces can be favorites, without duplicates. */
const addFavorite = async (clientId, commerceId) => {
  const commerce = await Commerce.findById(commerceId).populate(
    'user',
    'isActive',
  );

  if (!commerce) {
    throw new ApiError(404, 'Commerce was not found.');
  }

  if (!commerce.user?.isActive) {
    throw new ApiError(400, 'Only active commerces can be added as favorites.');
  }

  if (await Favorite.exists({ client: clientId, commerce: commerce._id })) {
    throw new ApiError(409, 'Commerce is already in your favorites.');
  }

  const favorite = await Favorite.create({
    client: clientId,
    commerce: commerce._id,
  });
  favorite.commerce = commerce;

  return favorite;
};

const removeFavorite = async (clientId, commerceId) => {
  const favorite = await Favorite.findOneAndDelete({
    client: clientId,
    commerce: commerceId,
  });

  if (!favorite) {
    throw new ApiError(404, 'Favorite was not found.');
  }
};

module.exports = {
  addFavorite,
  listFavorites,
  removeFavorite,
};
