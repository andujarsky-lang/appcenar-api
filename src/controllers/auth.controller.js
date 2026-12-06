const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../config/environment');
const { USER_ROLES } = require('../constants/domain');
const { Commerce, Role, User } = require('../models');
const {
  sendActivationEmail,
  sendPasswordResetEmail,
} = require('../services/email.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createToken, hashToken } = require('../utils/tokens');
const { signToken } = require('../utils/jwt');

const activationExpiration = () =>
  new Date(
    Date.now() + config.security.activationTokenHours * 60 * 60 * 1000,
  );

  const resetPasswordExpiration = () =>
  new Date(
    Date.now() +
      config.security.resetPasswordTokenHours * 60 * 60 * 1000,
  );

const publicUser = (user, roleName) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  role: roleName,
  isActive: user.isActive,
  isAvailable: user.isAvailable,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

const publicCommerce = (commerce) => ({
  id: commerce._id.toString(),
  user: commerce.user.toString(),
  commerceType: commerce.commerceType.toString(),
  name: commerce.name,
  description: commerce.description,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  logo: commerce.logo,
  createdAt: commerce.createdAt.toISOString(),
  updatedAt: commerce.updatedAt.toISOString(),
});

const getRole = async (name, session) => {
  const role = await Role.findOne({ name }).session(session);

  if (!role) {
    throw new ApiError(
      503,
      `The ${name} role is not initialized in the database.`,
    );
  }

  return role;
};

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

    if (emailError.code === 'EMAIL_NOT_CONFIGURED') {
      throw new ApiError(503, 'The email service is not configured.');
    }

    throw new ApiError(
      502,
      'The activation email could not be sent. Please try again.',
    );
  }
};

const registerUserWithRole = async (request, response, roleName) => {
  const {
    firstName,
    lastName,
    phone,
    email,
    userName,
    password,
  } = request.body;

  const passwordHash = await bcrypt.hash(
    password,
    config.security.bcryptRounds,
  );

  const activation = createToken();
  let user;

  await mongoose.connection.transaction(async (session) => {
    const role = await getRole(roleName, session);

    [user] = await User.create(
      [
        {
          firstName,
          lastName,
          userName,
          email,
          passwordHash,
          phone,
          profileImage: `/uploads/users/${request.file.filename}`,
          role: role._id,
          isActive: false,
          isAvailable: roleName === USER_ROLES.DELIVERY,
          activationTokenHash: activation.tokenHash,
          activationTokenExpiresAt: activationExpiration(),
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

  response.status(201).json({
    message: 'Account created. Check your email to activate it.',
    data: {
      user: publicUser(user, roleName),
    },
  });
};

const registerClient = asyncHandler((request, response) =>
  registerUserWithRole(request, response, USER_ROLES.CLIENT),
);

const registerDelivery = asyncHandler((request, response) =>
  registerUserWithRole(request, response, USER_ROLES.DELIVERY),
);

const registerCommerce = asyncHandler(async (request, response) => {
  const {
    name,
    description,
    phone,
    email,
    userName,
    openingTime,
    closingTime,
    commerceTypeId,
    password,
  } = request.body;

  const passwordHash = await bcrypt.hash(
    password,
    config.security.bcryptRounds,
  );

  const activation = createToken();
  let user;
  let commerce;

  await mongoose.connection.transaction(async (session) => {
    const role = await getRole(USER_ROLES.COMMERCE, session);

    [user] = await User.create(
      [
        {
          userName,
          email,
          passwordHash,
          phone,
          role: role._id,
          isActive: false,
          isAvailable: false,
          activationTokenHash: activation.tokenHash,
          activationTokenExpiresAt: activationExpiration(),
        },
      ],
      { session },
    );

    [commerce] = await Commerce.create(
      [
        {
          user: user._id,
          commerceType: commerceTypeId,
          name,
          description,
          phone,
          openingTime,
          closingTime,
          logo: `/uploads/commerces/${request.file.filename}`,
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

  response.status(201).json({
    message: 'Commerce created. Check your email to activate it.',
    data: {
      user: publicUser(user, USER_ROLES.COMMERCE),
      commerce: publicCommerce(commerce),
    },
  });
});

const activateAccount = asyncHandler(async (request, response) => {
  const activationTokenHash = hashToken(request.body.token);

  const candidate = await User.findOne({
    activationTokenHash,
    activationTokenExpiresAt: { $gt: new Date() },
    isActive: false,
  }).populate('role', 'name');

  if (!candidate?.role) {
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
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );

  if (!user) {
    throw new ApiError(400, 'The activation link is invalid or expired.');
  }

  response.json({
    message: 'Account activated. You can now sign in.',
  });
});

const forgotPassword = asyncHandler(async (request, response) => {
  const identifier = request.body.userNameOrEmail.trim().toLowerCase();

  const user = await User.findOne({
    $or: [
      { userName: identifier },
      { email: identifier },
    ],
    isActive: true,
  });

  if (user) {
    const reset = createToken();

    user.resetPasswordTokenHash = reset.tokenHash;
    user.resetPasswordExpiresAt = resetPasswordExpiration();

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

      if (error.code === 'EMAIL_NOT_CONFIGURED') {
        throw new ApiError(503, 'The email service is not configured.');
      }

      throw new ApiError(
        502,
        'The password reset email could not be sent. Please try again.',
      );
    }
  }

  response.json({
    message:
      'If the account exists, a password reset email has been sent.',
  });
});

const resetPassword = asyncHandler(async (request, response) => {
  const tokenHash = hashToken(request.body.token);

  const user = await User.findOneAndUpdate(
    {
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
      isActive: true,
    },
    {
      $set: {
        passwordHash: await bcrypt.hash(
          request.body.password,
          config.security.bcryptRounds,
        ),
        resetPasswordTokenHash: null,
        resetPasswordExpiresAt: null,
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );

  if (!user) {
    throw new ApiError(400, 'The reset link is invalid or expired.');
  }

  response.json({
    message: 'Password updated successfully.',
  });
});

// Iniciar sesión
const login = asyncHandler(async (request, response) => {
  const identifier = request.body.userNameOrEmail.trim().toLowerCase();

  const user = await User.findOne({
    $or: [
      { userName: identifier },
      { email: identifier },
    ],
  })
    .select('+passwordHash')
    .populate('role', 'name');

  if (
    !user?.role ||
    !(await bcrypt.compare(request.body.password, user.passwordHash))
  ) {
    throw new ApiError(401, 'Invalid credentials.');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'The account is inactive.');
  }

  const token = signToken(user._id);
  const payload = jwt.decode(token);

  response.json({
    token,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    user: {
      id: user._id.toString(),
      userName: user.userName,
      email: user.email,
      role: user.role.name,
    },
  });
});

module.exports = {
  activateAccount,
  forgotPassword,
  login,
  registerClient,
  registerCommerce,
  registerDelivery,
  resetPassword,
};