const { Commerce } = require('../models');
const ApiError = require('../utils/ApiError');

const findCommerceForUser = async (userId) => {
  const commerce = await Commerce.findOne({ user: userId });

  if (!commerce) {
    throw new ApiError(404, 'The authenticated commerce profile was not found.');
  }

  return commerce;
};

module.exports = {
  findCommerceForUser,
};
