const { USER_ROLES } = require('../constants/domain');
const { idOf } = require('./common');

const toUserProfile = (user) => ({
  id: idOf(user),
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

const toCommerceProfile = (commerce) => ({
  id: idOf(commerce),
  commerceType: commerce.commerceType?._id
    ? {
        id: idOf(commerce.commerceType),
        name: commerce.commerceType.name,
        icon: commerce.commerceType.icon,
      }
    : { id: idOf(commerce.commerceType) },
  name: commerce.name,
  description: commerce.description,
  phone: commerce.phone,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  logo: commerce.logo,
  createdAt: commerce.createdAt,
  updatedAt: commerce.updatedAt,
});

const toProfileResponse = ({ user, commerce }) => ({
  user: toUserProfile(user),
  ...(commerce ? { commerce: toCommerceProfile(commerce) } : {}),
});

module.exports = {
  toProfileResponse,
};
