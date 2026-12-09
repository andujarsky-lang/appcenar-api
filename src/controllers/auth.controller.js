const { USER_ROLES } = require('../constants/domain');
const {
  toLoginResponse,
  toRegisteredCommerce,
  toRegisteredUser,
} = require('../mappers/auth.mapper');
const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

const registerPersonWithRole = (roleName) =>
  asyncHandler(async (request, response) => {
    const user = await authService.registerPerson(
      roleName,
      request.body,
      request.file,
    );

    response.status(201).json({
      message: 'Account created. Check your email to activate it.',
      data: { user: toRegisteredUser(user, roleName) },
    });
  });

const registerClient = registerPersonWithRole(USER_ROLES.CLIENT);
const registerDelivery = registerPersonWithRole(USER_ROLES.DELIVERY);

const registerCommerce = asyncHandler(async (request, response) => {
  const { user, commerce } = await authService.registerCommerce(
    request.body,
    request.file,
  );

  response.status(201).json({
    message: 'Commerce created. Check your email to activate it.',
    data: {
      user: toRegisteredUser(user, USER_ROLES.COMMERCE),
      commerce: toRegisteredCommerce(commerce),
    },
  });
});

const activateAccount = asyncHandler(async (request, response) => {
  await authService.activateAccount(request.body.token);
  response.json({ message: 'Account activated. You can now sign in.' });
});

const login = asyncHandler(async (request, response) => {
  const session = await authService.login(
    request.body.userNameOrEmail,
    request.body.password,
  );
  response.json(toLoginResponse(session));
});

const forgotPassword = asyncHandler(async (request, response) => {
  await authService.requestPasswordReset(request.body.userNameOrEmail);
  response.json({
    message: 'If the account exists, a password reset email has been sent.',
  });
});

const resetPassword = asyncHandler(async (request, response) => {
  await authService.resetPassword(request.body.token, request.body.password);
  response.json({ message: 'Password updated successfully.' });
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
