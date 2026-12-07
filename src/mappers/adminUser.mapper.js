const { idOf } = require('./common');

const toClient = ({ user, orderCount }) => ({
  id: idOf(user),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  isActive: user.isActive,
  orderCount,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const toDelivery = ({ user, deliveredOrderCount }) => ({
  id: idOf(user),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  isActive: user.isActive,
  isAvailable: user.isAvailable,
  deliveredOrderCount,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const toCommerce = ({ commerce, user, orderCount }) => ({
  id: idOf(commerce),
  userId: idOf(user),
  commerceType: idOf(commerce.commerceType),
  name: commerce.name,
  logo: commerce.logo,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  email: user.email,
  isActive: user.isActive,
  orderCount,
  createdAt: commerce.createdAt,
  updatedAt: commerce.updatedAt,
});

const toAdmin = (user) => ({
  id: idOf(user),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  identityCard: user.identityCard,
  isActive: user.isActive,
  isDefaultAdmin: user.isDefaultAdmin,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const toUserStatus = (user) => ({
  id: idOf(user),
  isActive: user.isActive,
});

module.exports = {
  toAdmin,
  toClient,
  toCommerce,
  toDelivery,
  toUserStatus,
};
