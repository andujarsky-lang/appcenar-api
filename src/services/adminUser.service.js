const bcrypt = require('bcryptjs');
const config = require('../config/environment');
const { ORDER_STATUSES, USER_ROLES } = require('../constants/domain');
const { Commerce, Order, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage, searchRegex } = require('../utils/pagination');
const { findRoleByName } = require('./role.service');

const PERSON_SORT_FIELDS = [
  'firstName',
  'lastName',
  'userName',
  'email',
  'isActive',
  'createdAt',
  'updatedAt',
];
const DEFAULT_SORT = { field: 'createdAt', direction: 'desc' };

const listUsersOfRole = async (roleName, query, sortableFields) => {
  const role = await findRoleByName(roleName);
  const filter = { role: role._id };
  const search = searchRegex(query.search);

  if (typeof query.isActive === 'string') {
    filter.isActive = query.isActive === 'true';
  }

  if (search) {
    filter.$or = [
      { firstName: search },
      { lastName: search },
      { userName: search },
      { email: search },
    ];
  }

  return findPage(User, {
    filter,
    query,
    sortableFields,
    defaultSort: DEFAULT_SORT,
  });
};

const countOrdersBy = async (field, ids, extraMatch = {}) => {
  const counts = await Order.aggregate([
    { $match: { [field]: { $in: ids }, ...extraMatch } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);

  return new Map(counts.map((item) => [item._id.toString(), item.count]));
};

/** Clients with their number of orders. */
const listClients = async (query) => {
  const page = await listUsersOfRole(
    USER_ROLES.CLIENT,
    query,
    PERSON_SORT_FIELDS,
  );
  const counts = await countOrdersBy(
    'client',
    page.items.map((user) => user._id),
  );

  return {
    ...page,
    items: page.items.map((user) => ({
      user,
      orderCount: counts.get(user._id.toString()) || 0,
    })),
  };
};

/** Deliveries with their number of delivered (completed) orders. */
const listDeliveries = async (query) => {
  const page = await listUsersOfRole(USER_ROLES.DELIVERY, query, [
    ...PERSON_SORT_FIELDS,
    'isAvailable',
  ]);
  const counts = await countOrdersBy(
    'delivery',
    page.items.map((user) => user._id),
    { status: ORDER_STATUSES.COMPLETED },
  );

  return {
    ...page,
    items: page.items.map((user) => ({
      user,
      deliveredOrderCount: counts.get(user._id.toString()) || 0,
    })),
  };
};

/** Commerces with their owner user and number of orders. */
const listCommerces = async (query) => {
  const page = await listUsersOfRole(USER_ROLES.COMMERCE, query, [
    'userName',
    'email',
    'isActive',
    'createdAt',
    'updatedAt',
  ]);
  const userById = new Map(
    page.items.map((user) => [user._id.toString(), user]),
  );
  const commerces = await Commerce.find({
    user: { $in: page.items.map((user) => user._id) },
  }).lean();
  const counts = await countOrdersBy(
    'commerce',
    commerces.map((commerce) => commerce._id),
  );

  return {
    ...page,
    items: commerces.map((commerce) => ({
      commerce,
      user: userById.get(commerce.user.toString()),
      orderCount: counts.get(commerce._id.toString()) || 0,
    })),
  };
};

const listAdmins = (query) =>
  listUsersOfRole(USER_ROLES.ADMIN, query, PERSON_SORT_FIELDS);

const hashPassword = (password) =>
  bcrypt.hash(password, config.security.bcryptRounds);

const createAdmin = async (data) => {
  const role = await findRoleByName(USER_ROLES.ADMIN);

  return User.create({
    firstName: data.firstName,
    lastName: data.lastName,
    userName: data.userName,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    phone: data.phone,
    identityCard: data.identityCard || null,
    role: role._id,
    isActive: true,
  });
};

// Neither the default admin nor the authenticated admin can be modified.
const assertModifiable = (user, actingUserId, ownAccountMessage) => {
  if (user.isDefaultAdmin) {
    throw new ApiError(403, 'The default administrator cannot be modified.');
  }

  if (user._id.toString() === actingUserId.toString()) {
    throw new ApiError(403, ownAccountMessage);
  }
};

const updateAdmin = async (adminId, data, actingUserId) => {
  const role = await findRoleByName(USER_ROLES.ADMIN);
  const user = await User.findOne({ _id: adminId, role: role._id });

  if (!user) {
    throw new ApiError(404, 'Administrator was not found.');
  }

  assertModifiable(user, actingUserId, 'You cannot edit your own account.');

  user.firstName = data.firstName;
  user.lastName = data.lastName;
  user.userName = data.userName;
  user.email = data.email;
  user.phone = data.phone;

  if (data.identityCard !== undefined) {
    user.identityCard = data.identityCard || null;
  }

  if (data.password) {
    user.passwordHash = await hashPassword(data.password);
  }

  await user.save();

  return user;
};

/**
 * Activates or inactivates a user. An inactive delivery receives no orders;
 * when reactivated it is available again unless it has an order in progress.
 */
const updateUserStatus = async (userId, isActive, actingUserId) => {
  const user = await User.findById(userId).populate('role', 'name');

  if (!user) {
    throw new ApiError(404, 'User was not found.');
  }

  assertModifiable(user, actingUserId, 'You cannot change your own status.');

  user.isActive = isActive;

  if (user.role?.name === USER_ROLES.DELIVERY) {
    const hasOrderInProgress = await Order.exists({
      delivery: user._id,
      status: ORDER_STATUSES.IN_PROGRESS,
    });
    user.isAvailable = isActive && !hasOrderInProgress;
  }

  await user.save();

  return user;
};

module.exports = {
  createAdmin,
  listAdmins,
  listClients,
  listCommerces,
  listDeliveries,
  updateAdmin,
  updateUserStatus,
};
