const { USER_ROLES } = require('../constants/domain');
const { Commerce, Order, User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const roleByName = async (roleName) => {
  const role = await User.db.model('Role').findOne({ name: roleName }).lean();

  if (!role) {
    throw new ApiError(500, `The ${roleName} role is not initialized.`);
  }

  return role;
};

const publicClient = (user, orderCount) => ({
  id: user._id.toString(),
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

const publicDelivery = (user, deliveredCount) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  isActive: user.isActive,
  isAvailable: user.isAvailable,
  deliveredOrderCount: deliveredCount,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const publicCommerce = (commerce, user, orderCount) => ({
  id: commerce._id.toString(),
  userId: user._id.toString(),
  commerceType: commerce.commerceType.toString(),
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

const publicAdmin = (user) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  userName: user.userName,
  email: user.email,
  phone: user.phone,
  isActive: user.isActive,
  isDefaultAdmin: user.isDefaultAdmin,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const listRoleUsers = async ({
  request,
  extraFilter = {},
  sortableFields,
  defaultSort,
}) => {
  const { page, pageSize } = paginationFrom(request.query);
  const filter = { role: request.role._id, ...extraFilter };

  if (typeof request.query.isActive === 'string') {
    filter.isActive = request.query.isActive === 'true';
  }

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [
      { firstName: search },
      { lastName: search },
      { userName: search },
      { email: search },
    ];
  }

  const [users, totalItems] = await Promise.all([
    User.find(filter)
      .sort(sortFrom(request.query, sortableFields, defaultSort))
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    User.countDocuments(filter),
  ]);

  return { users, totalItems, page, pageSize };
};

const getClients = asyncHandler(async (request, response) => {
  request.role = await roleByName(USER_ROLES.CLIENT);
  const { users, totalItems, page, pageSize } = await listRoleUsers({
    request,
    sortableFields: [
      'firstName',
      'lastName',
      'userName',
      'email',
      'isActive',
      'createdAt',
      'updatedAt',
    ],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });

  const userIds = users.map((user) => user._id);
  const counts = await Order.aggregate([
    { $match: { client: { $in: userIds } } },
    { $group: { _id: '$client', count: { $sum: 1 } } },
  ]);
  const countByUser = new Map(
    counts.map((item) => [item._id.toString(), item.count]),
  );

  response.json({
    data: users.map((user) =>
      publicClient(user, countByUser.get(user._id.toString()) || 0),
    ),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getDeliveries = asyncHandler(async (request, response) => {
  request.role = await roleByName(USER_ROLES.DELIVERY);
  const { users, totalItems, page, pageSize } = await listRoleUsers({
    request,
    sortableFields: [
      'firstName',
      'lastName',
      'userName',
      'email',
      'isActive',
      'isAvailable',
      'createdAt',
      'updatedAt',
    ],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });

  const userIds = users.map((user) => user._id);
  const counts = await Order.aggregate([
    {
      $match: {
        delivery: { $in: userIds },
        status: 'Completed',
      },
    },
    { $group: { _id: '$delivery', count: { $sum: 1 } } },
  ]);
  const countByUser = new Map(
    counts.map((item) => [item._id.toString(), item.count]),
  );

  response.json({
    data: users.map((user) =>
      publicDelivery(user, countByUser.get(user._id.toString()) || 0),
    ),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getCommerces = asyncHandler(async (request, response) => {
  request.role = await roleByName(USER_ROLES.COMMERCE);
  const { users, totalItems, page, pageSize } = await listRoleUsers({
    request,
    sortableFields: [
      'userName',
      'email',
      'isActive',
      'createdAt',
      'updatedAt',
    ],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });

  const userById = new Map(users.map((user) => [user._id.toString(), user]));
  const commerces = await Commerce.find({
    user: { $in: users.map((user) => user._id) },
  }).lean();
  const counts = await Order.aggregate([
    { $match: { commerce: { $in: commerces.map((item) => item._id) } } },
    { $group: { _id: '$commerce', count: { $sum: 1 } } },
  ]);
  const countByCommerce = new Map(
    counts.map((item) => [item._id.toString(), item.count]),
  );

  response.json({
    data: commerces.map((commerce) => {
      const user = userById.get(commerce.user.toString());
      return publicCommerce(
        commerce,
        user,
        countByCommerce.get(commerce._id.toString()) || 0,
      );
    }),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getAdmins = asyncHandler(async (request, response) => {
  request.role = await roleByName(USER_ROLES.ADMIN);
  const { users, totalItems, page, pageSize } = await listRoleUsers({
    request,
    sortableFields: [
      'firstName',
      'lastName',
      'userName',
      'email',
      'isActive',
      'createdAt',
      'updatedAt',
    ],
    defaultSort: { field: 'createdAt', direction: 'desc' },
  });

  response.json({
    data: users.map(publicAdmin),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const createAdmin = asyncHandler(async (request, response) => {
  const bcrypt = require('bcryptjs');
  const config = require('../config/environment');
  const role = await User.db.model('Role').findOne({ name: USER_ROLES.ADMIN });

  if (!role) {
    throw new ApiError(500, 'The Admin role is not initialized.');
  }

  const passwordHash = await bcrypt.hash(
    request.body.password,
    config.security.bcryptRounds,
  );
  const user = await User.create({
    firstName: request.body.firstName,
    lastName: request.body.lastName,
    userName: request.body.userName,
    email: request.body.email,
    passwordHash,
    phone: request.body.phone,
    role: role._id,
    isActive: true,
  });

  response.status(201).json({ data: publicAdmin(user) });
});

const updateAdmin = asyncHandler(async (request, response) => {
  const bcrypt = require('bcryptjs');
  const config = require('../config/environment');
  const role = await User.db.model('Role').findOne({ name: USER_ROLES.ADMIN });

  if (!role) {
    throw new ApiError(500, 'The Admin role is not initialized.');
  }

  const user = await User.findOne({
    _id: request.params.id,
    role: role._id,
  });

  if (!user) {
    throw new ApiError(404, 'Administrator was not found.');
  }

  if (user.isDefaultAdmin) {
    throw new ApiError(403, 'The default administrator cannot be modified.');
  }

  if (user._id.toString() === request.user._id.toString()) {
    throw new ApiError(403, 'You cannot edit your own account.');
  }

  user.firstName = request.body.firstName;
  user.lastName = request.body.lastName;
  user.userName = request.body.userName;
  user.email = request.body.email;
  user.phone = request.body.phone;

  if (request.body.password) {
    user.passwordHash = await bcrypt.hash(
      request.body.password,
      config.security.bcryptRounds,
    );
  }

  await user.save();
  response.json({ data: publicAdmin(user) });
});

const updateUserStatus = asyncHandler(async (request, response) => {
  const user = await User.findById(request.params.id);

  if (!user) {
    throw new ApiError(404, 'User was not found.');
  }

  if (user.isDefaultAdmin) {
    throw new ApiError(403, 'The default administrator cannot be modified.');
  }

  if (user._id.toString() === request.user._id.toString()) {
    throw new ApiError(403, 'You cannot change your own status.');
  }

  user.isActive = request.body.isActive;
  await user.save();

  response.json({
    data: {
      id: user._id.toString(),
      isActive: user.isActive,
    },
  });
});

module.exports = {
  createAdmin,
  getAdmins,
  getClients,
  getCommerces,
  getDeliveries,
  updateAdmin,
  updateUserStatus,
};