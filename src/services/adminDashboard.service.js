const { USER_ROLES } = require('../constants/domain');
const { Order, Product, User } = require('../models');
const { findRoleByName } = require('./role.service');

const countUsersByStatus = async (roleName) => {
  const role = await findRoleByName(roleName);
  const [active, inactive] = await Promise.all([
    User.countDocuments({ role: role._id, isActive: true }),
    User.countDocuments({ role: role._id, isActive: false }),
  ]);

  return { active, inactive };
};

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));

/** Indicators shown on the administrator home. */
const getDashboardMetrics = async () => {
  const [clients, deliveries, commerces, totalOrders, ordersToday, products] =
    await Promise.all([
      countUsersByStatus(USER_ROLES.CLIENT),
      countUsersByStatus(USER_ROLES.DELIVERY),
      countUsersByStatus(USER_ROLES.COMMERCE),
      Order.countDocuments({}),
      Order.countDocuments({ createdAt: { $gte: startOfToday() } }),
      Product.countDocuments({}),
    ]);

  return {
    orders: { total: totalOrders, today: ordersToday },
    commerces,
    clients,
    deliveries,
    products: { total: products },
  };
};

module.exports = {
  getDashboardMetrics,
};
