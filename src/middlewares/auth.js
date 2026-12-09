const mongoose = require('mongoose');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/jwt');

const authenticate = asyncHandler(async (request, response, next) => {
  const authorization = request.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Authentication is required.');
  }

  const payload = verifyToken(token);

  if (!mongoose.isValidObjectId(payload.sub)) {
    throw new ApiError(401, 'The authentication token is invalid or expired.');
  }

  const user = await User.findById(payload.sub).populate('role', 'name');

  if (!user?.isActive || !user.role) {
    throw new ApiError(401, 'The authenticated user is invalid or inactive.');
  }

  request.user = user;
  next();
});

const authorize =
  (...allowedRoles) =>
  (request, response, next) => {
    const roleName = request.user?.role?.name;

    if (!roleName || !allowedRoles.includes(roleName)) {
      next(new ApiError(403, 'You do not have permission for this action.'));
      return;
    }

    next();
  };

module.exports = {
  authenticate,
  authorize,
};
