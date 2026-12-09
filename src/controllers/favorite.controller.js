const { toFavorite } = require('../mappers/favorite.mapper');
const favoriteService = require('../services/favorite.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const getFavorites = asyncHandler(async (request, response) => {
  const page = await favoriteService.listFavorites(
    request.user._id,
    request.query,
  );
  response.json(pageResponse(page.items.map(toFavorite), page));
});

const addFavorite = asyncHandler(async (request, response) => {
  const favorite = await favoriteService.addFavorite(
    request.user._id,
    request.body.commerceId,
  );
  response.status(201).json({ data: toFavorite(favorite) });
});

const removeFavorite = asyncHandler(async (request, response) => {
  await favoriteService.removeFavorite(
    request.user._id,
    request.params.commerceId,
  );
  response.status(204).end();
});

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
};
