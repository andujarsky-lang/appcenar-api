const mongoose = require('mongoose');
const { Commerce, Order, Product, User } = require('../models');
const { USER_ROLES } = require('../constants/domain');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const roleFilter = async (roleName) => {
  const role = await mongoose.model('Role').findOne({ name: roleName }).lean();

  if (!role) {
    throw new ApiError(500, `The ${roleName} role is not initialized.`);
  }

  return role._id;
};

const countByRoleStatus = async (roleName) => {
  const roleId = await roleFilter(roleName);
  const [active, inactive] = await Promise.all([
    User.countDocuments({ role: roleId, isActive: true }),
    User.countDocuments({ role: roleId, isActive: false }),
  ]);

  return { active, inactive };
};

const getDashboardMetrics = asyncHandler(async (request, response) => {
  const [client, delivery, commerce, totalOrders, ordersToday, totalProducts] =
    await Promise.all([
      countByRoleStatus(USER_ROLES.CLIENT),
      countByRoleStatus(USER_ROLES.DELIVERY),
      countByRoleStatus(USER_ROLES.COMMERCE),
      Order.countDocuments({}),
      Order.countDocuments({
        createdAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      }),
      Product.countDocuments({}),
    ]);

  response.json({
    data: {
      orders: {
        total: totalOrders,
        today: ordersToday,
      },
      commerces: {
        active: commerce.active,
        inactive: commerce.inactive,
      },
      clients: {
        active: client.active,
        inactive: client.inactive,
      },
      deliveries: {
        active: delivery.active,
        inactive: delivery.inactive,
      },
      products: {
        total: totalProducts,
      },
    },
  });
});

module.exports = {
  getDashboardMetrics,
};