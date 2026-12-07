const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../config/environment');
const { USER_ROLES } = require('../constants/domain');
const { Commerce, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { storedPathFor } = require('../utils/files');
const { signToken } = require('../utils/jwt');
const { createToken, hashToken } = require('../utils/tokens');
const {
  sendActivationEmail,
  sendPasswordResetEmail,
} = require('./email.service');
const { findRoleByName } = require('./role.service');

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

const hashPassword = (password) =>
  bcrypt.hash(password, config.security.bcryptRounds);

const emailFailure = (error, fallbackMessage) => {
  if (error.code === 'EMAIL_NOT_CONFIGURED') {
    return new ApiError(503, 'The email service is not configured.');
  }

  return new ApiError(502, fallbackMessage);
};

// Sends the activation email; if it fails, the new account is removed so the
// user can register again with the same userName and email.
const sendActivationOrRollback = async ({
  email,
  displayName,
  token,
  rollback,
}) => {
  try {
    await sendActivationEmail({ email, displayName, token });
  } catch (emailError) {
    try {
      await rollback();
    } catch (rollbackError) {
      console.error('Registration rollback failed.', rollbackError);
      throw new ApiError(
        500,
        'The registration could not be completed safely.',
      );
    }

    console.error(`Activation email failed: ${emailError.message}`);
    throw emailFailure(
      emailError,
      'The activation email could not be sent. Please try again.',
    );
  }
};

/** Registers a Client or Delivery. Accounts start inactive. */
const registerPerson = async (roleName, data, profileImageFile) => {
  const passwordHash = await hashPassword(data.password);
  const activation = createToken();
  let user;

  await mongoose.connection.transaction(async (session) => {
    const role = await findRoleByName(roleName, session);
    [user] = await User.create(
      [
        {
          firstName: data.firstName,
          lastName: data.lastName,
          userName: data.userName,
          email: data.email,
          passwordHash,
          phone: data.phone,
          profileImage: storedPathFor('users', profileImageFile),
          role: role._id,
          isActive: false,
          // A new delivery has no orders in progress, so it starts available.
          isAvailable: roleName === USER_ROLES.DELIVERY,
          activationTokenHash: activation.tokenHash,
          activationTokenExpiresAt: hoursFromNow(
            config.security.activationTokenHours,
          ),
        },
      ],
      { session },
    );
  });

  await sendActivationOrRollback({
    email: user.email,
    displayName: user.firstName,
    token: activation.token,
    rollback: () => User.deleteOne({ _id: user._id }),
  });

  return user;
};

/** Registers a Commerce user and its related commerce profile. */
const registerCommerce = async (data, logoFile) => {
  const passwordHash = await hashPassword(data.password);
  const activation = createToken();
  let user;
  let commerce;

  await mongoose.connection.transaction(async (session) => {
    const role = await findRoleByName(USER_ROLES.COMMERCE, session);

    [user] = await User.create(
      [
        {
          userName: data.userName,
          email: data.email,
          passwordHash,
          phone: data.phone,
          role: role._id,
          isActive: false,
          isAvailable: false,
          activationTokenHash: activation.tokenHash,
          activationTokenExpiresAt: hoursFromNow(
            config.security.activationTokenHours,
          ),
        },
      ],
      { session },
    );

    [commerce] = await Commerce.create(
      [
        {
          user: user._id,
          commerceType: data.commerceTypeId,
          name: data.name,
          description: data.description,
          phone: data.phone,
          openingTime: data.openingTime,
          closingTime: data.closingTime,
          logo: storedPathFor('commerces', logoFile),
        },
      ],
      { session },
    );
  });

  await sendActivationOrRollback({
    email: user.email,
    displayName: commerce.name,
    token: activation.token,
    rollback: () =>
      mongoose.connection.transaction(async (session) => {
        await Commerce.deleteOne({ _id: commerce._id }).session(session);
        await User.deleteOne({ _id: user._id }).session(session);
      }),
  });

  return { user, commerce };
};

/** Activates an account. The token can only be used once. */
const activateAccount = async (token) => {
  const activationTokenHash = hashToken(token);
  const candidate = await User.findOne({ activationTokenHash })
    .select('+activationTokenExpiresAt')
    .populate('role', 'name');

  if (!candidate) {
    throw new ApiError(404, 'The activation token was not found.');
  }

  const isExpired =
    !candidate.activationTokenExpiresAt ||
    candidate.activationTokenExpiresAt <= new Date();

  if (candidate.isActive || !candidate.role || isExpired) {
    throw new ApiError(400, 'The activation link is invalid or expired.');
  }

  const user = await User.findOneAndUpdate(
    {
      _id: candidate._id,
      activationTokenHash,
      activationTokenExpiresAt: { $gt: new Date() },
      isActive: false,
    },
    {
      $set: {
        isActive: true,
        isAvailable: candidate.role.name === USER_ROLES.DELIVERY,
        activationTokenHash: null,
        activationTokenExpiresAt: null,
      },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!user) {
    throw new ApiError(400, 'The activation link is invalid or expired.');
  }
};

const findByIdentifier = (identifier, extraFilter = {}) => {
  const value = identifier.trim().toLowerCase();

  return User.findOne({
    $or: [{ userName: value }, { email: value }],
    ...extraFilter,
  });
};

/** Authenticates with userName or email. Inactive users are rejected. */
const login = async (userNameOrEmail, password) => {
  const user = await findByIdentifier(userNameOrEmail)
    .select('+passwordHash')
    .populate('role', 'name');

  if (!user?.role || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid credentials.');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'The account is inactive.');
  }

  const token = signToken(user._id);
  const { exp } = jwt.decode(token);

  return {
    token,
    expiresAt: new Date(exp * 1000).toISOString(),
    user,
  };
};

/**
 * Sends a password reset link. It does nothing for unknown accounts so the
 * response never reveals which users exist.
 */
const requestPasswordReset = async (userNameOrEmail) => {
  const user = await findByIdentifier(userNameOrEmail, { isActive: true });

  if (!user) {
    return;
  }

  const reset = createToken();
  user.resetPasswordTokenHash = reset.tokenHash;
  user.resetPasswordExpiresAt = hoursFromNow(
    config.security.resetPasswordTokenHours,
  );
  await user.save();

  try {
    await sendPasswordResetEmail({
      email: user.email,
      displayName: user.firstName || user.userName,
      token: reset.token,
    });
  } catch (error) {
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    throw emailFailure(
      error,
      'The password reset email could not be sent. Please try again.',
    );
  }
};

/** Sets a new password. The reset token is invalidated after use. */
const resetPassword = async (token, password) => {
  const user = await User.findOneAndUpdate(
    {
      resetPasswordTokenHash: hashToken(token),
      resetPasswordExpiresAt: { $gt: new Date() },
      isActive: true,
    },
    {
      $set: {
        passwordHash: await hashPassword(password),
        resetPasswordTokenHash: null,
        resetPasswordExpiresAt: null,
      },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!user) {
    throw new ApiError(400, 'The reset link is invalid or expired.');
  }
};

module.exports = {
  activateAccount,
  login,
  registerCommerce,
  registerPerson,
  requestPasswordReset,
  resetPassword,
};
