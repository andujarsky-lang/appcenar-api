const { USER_ROLES } = require('../constants/domain');
const { Commerce, User } = require('../models');
const { runInTransaction } = require('../database/transaction');
const ApiError = require('../utils/ApiError');
const { removeStoredFiles, storedPathFor } = require('../utils/files');

const PERSON_FIELDS = ['firstName', 'lastName', 'phone'];

const findCommerceProfile = async (userId) => {
  const commerce = await Commerce.findOne({ user: userId }).populate(
    'commerceType',
    'name icon',
  );

  if (!commerce) {
    throw new ApiError(404, 'Commerce profile was not found.');
  }

  return commerce;
};

/** Profile of the authenticated user; Commerce users include their commerce. */
const getProfile = async (user) => ({
  user,
  commerce:
    user.role.name === USER_ROLES.COMMERCE
      ? await findCommerceProfile(user._id)
      : null,
});

const updatePerson = async (user, data, imageFile) => {
  const previousImage = user.profileImage;

  PERSON_FIELDS.forEach((field) => {
    if (data[field] !== undefined) {
      user[field] = data[field];
    }
  });

  if (imageFile) {
    user.profileImage = storedPathFor('users', imageFile);
  }

  await user.save();

  if (imageFile) {
    await removeStoredFiles([previousImage]);
  }
};

const updateCommerce = async (user, data, logoFile) => {
  const commerce = await Commerce.findOne({ user: user._id });

  if (!commerce) {
    throw new ApiError(404, 'Commerce profile was not found.');
  }

  if (
    data.email &&
    (await User.exists({ email: data.email, _id: { $ne: user._id } }))
  ) {
    throw new ApiError(409, 'Email is already registered.');
  }

  const openingTime = data.openingTime ?? commerce.openingTime;
  const closingTime = data.closingTime ?? commerce.closingTime;

  if (openingTime === closingTime) {
    throw new ApiError(400, 'Opening and closing times must be different.');
  }

  const previousLogo = commerce.logo;

  await runInTransaction(async (session) => {
    if (data.email !== undefined) {
      user.email = data.email;
    }

    if (data.phone !== undefined) {
      user.phone = data.phone;
      commerce.phone = data.phone;
    }

    commerce.openingTime = openingTime;
    commerce.closingTime = closingTime;

    if (logoFile) {
      commerce.logo = storedPathFor('commerces', logoFile);
    }

    await user.save({ session });
    await commerce.save({ session });
  });

  if (logoFile) {
    await removeStoredFiles([previousLogo]);
  }
};

/** Updates the authenticated profile; the editable fields depend on the role. */
const updateProfile = async (user, data, file) => {
  if (Object.keys(data).length === 0 && !file) {
    throw new ApiError(400, 'At least one profile field is required.');
  }

  const roleName = user.role.name;

  if ([USER_ROLES.CLIENT, USER_ROLES.DELIVERY].includes(roleName)) {
    await updatePerson(user, data, file);
  } else if (roleName === USER_ROLES.COMMERCE) {
    await updateCommerce(user, data, file);
  } else {
    throw new ApiError(403, 'This role cannot update its profile here.');
  }

  return getProfile(user);
};

module.exports = {
  getProfile,
  updateProfile,
};
