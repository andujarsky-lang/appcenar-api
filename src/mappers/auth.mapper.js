const { idOf, isoDate } = require('./common');

const toRegisteredUser = (user, roleName) => ({
  id: idOf(user),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  role: roleName,
  isActive: user.isActive,
  isAvailable: user.isAvailable,
  createdAt: isoDate(user.createdAt),
  updatedAt: isoDate(user.updatedAt),
});

const toRegisteredCommerce = (commerce) => ({
  id: idOf(commerce),
  user: idOf(commerce.user),
  commerceType: idOf(commerce.commerceType),
  name: commerce.name,
  description: commerce.description,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  logo: commerce.logo,
  createdAt: isoDate(commerce.createdAt),
  updatedAt: isoDate(commerce.updatedAt),
});

const toLoginResponse = ({ token, expiresAt, user }) => ({
  token,
  expiresAt,
  user: {
    id: idOf(user),
    userName: user.userName,
    email: user.email,
    role: user.role.name,
  },
});

module.exports = {
  toLoginResponse,
  toRegisteredCommerce,
  toRegisteredUser,
};
