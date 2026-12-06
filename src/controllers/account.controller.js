const mongoose = require('mongoose');
const { USER_ROLES } = require('../constants/domain');
const { Commerce, User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeStoredFiles } = require('../utils/files');

const userProfile = (user) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  role: user.role.name,
  isActive: user.isActive,
  ...(user.role.name === USER_ROLES.DELIVERY
    ? { isAvailable: user.isAvailable }
    : {}),
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const commerceProfile = (commerce) => ({
  id: commerce._id.toString(),
  commerceType: commerce.commerceType?._id
    ? {
        id: commerce.commerceType._id.toString(),
        name: commerce.commerceType.name,
        icon: commerce.commerceType.icon,
      }
    : { id: commerce.commerceType.toString() },
  name: commerce.name,
  description: commerce.description,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  logo: commerce.logo,
  createdAt: commerce.createdAt,
  updatedAt: commerce.updatedAt,
});

const profileResponse = async (user) => {
  const data = { user: userProfile(user) };

  if (user.role.name === USER_ROLES.COMMERCE) {
    const commerce = await Commerce.findOne({ user: user._id }).populate(
      'commerceType',
      'name icon',
    );

    if (!commerce) {
      throw new ApiError(404, 'Commerce profile was not found.');
    }

    data.commerce = commerceProfile(commerce);
  }

  return data;
};

const getProfile = asyncHandler(async (request, response) => {
  response.json({ data: await profileResponse(request.user) });
});

const updatePerson = async (request) => {
  const user = request.user;
  const previousImage = user.profileImage;

  for (const field of ['firstName', 'lastName', 'phone']) {
    if (request.body[field] !== undefined) {
      user[field] = request.body[field];
    }
  }

  if (request.file) {
    user.profileImage = `/uploads/users/${request.file.filename}`;
  }

  await user.save();

  if (request.file) {
    await removeStoredFiles([previousImage]);
  }
};

const updateCommerce = async (request) => {
  const user = request.user;
  const commerce = await Commerce.findOne({ user: user._id });

  if (!commerce) {
    throw new ApiError(404, 'Commerce profile was not found.');
  }

  if (
    request.body.email &&
    (await User.exists({
      email: request.body.email,
      _id: { $ne: user._id },
    }))
  ) {
    throw new ApiError(409, 'Email is already registered.');
  }

  const nextOpeningTime =
    request.body.openingTime ?? commerce.openingTime;
  const nextClosingTime =
    request.body.closingTime ?? commerce.closingTime;

  if (nextOpeningTime === nextClosingTime) {
    throw new ApiError(
      400,
      'Opening and closing times must be different.',
    );
  }

  const previousLogo = commerce.logo;

  await mongoose.connection.transaction(async (session) => {
    if (request.body.email !== undefined) user.email = request.body.email;
    if (request.body.phone !== undefined) {
      user.phone = request.body.phone;
      commerce.phone = request.body.phone;
    }
    commerce.openingTime = nextOpeningTime;
    commerce.closingTime = nextClosingTime;
    if (request.file) {
      commerce.logo = `/uploads/commerces/${request.file.filename}`;
    }

    await user.save({ session });
    await commerce.save({ session });
  });

  if (request.file) {
    await removeStoredFiles([previousLogo]);
  }
};

const updateProfile = asyncHandler(async (request, response) => {
  const roleName = request.user.role.name;
  const hasBodyUpdates = Object.keys(request.body).length > 0;

  if (!hasBodyUpdates && !request.file) {
    throw new ApiError(400, 'At least one profile field is required.');
  }

  if ([USER_ROLES.CLIENT, USER_ROLES.DELIVERY].includes(roleName)) {
    await updatePerson(request);
  } else if (roleName === USER_ROLES.COMMERCE) {
    await updateCommerce(request);
  } else {
    throw new ApiError(403, 'This role cannot update its profile here.');
  }

  response.json({ data: await profileResponse(request.user) });
});

module.exports = {
  getProfile,
  updateProfile,
};
