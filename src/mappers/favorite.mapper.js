const { idOf } = require('./common');

const toFavorite = (favorite) => ({
  id: idOf(favorite),
  commerce: {
    id: idOf(favorite.commerce),
    name: favorite.commerce.name,
    description: favorite.commerce.description,
    phone: favorite.commerce.phone,
    openingTime: favorite.commerce.openingTime,
    closingTime: favorite.commerce.closingTime,
    logo: favorite.commerce.logo,
  },
  createdAt: favorite.createdAt,
});

module.exports = {
  toFavorite,
};
