const express = require('express');
const config = require('../config/environment');
const addressRoutes = require('./address.routes');
const adminDashboardRoutes = require('./adminDashboard.routes');
const adminUserRoutes = require('./adminUser.routes');
const authRoutes = require('./auth.routes');
const commerceCatalogRoutes = require('./commerceCatalog.routes');
const commerceTypeCatalogRoutes = require('./commerceTypeCatalog.routes');
const configurationRoutes = require('./configuration.routes');
const adminCommerceTypeRoutes = require('./adminCommerceType.routes');
const categoryRoutes = require('./category.routes');
const favoriteRoutes = require('./favorite.routes');
const productRoutes = require('./product.routes');
const orderRoutes = require('./order.routes');

const router = express.Router();
const accountRoutes = require('./account.routes');
const deliveryRoutes = require('./delivery.routes');

router.get('/health', (request, response) => {
  response.json({
    status: 'ok',
    environment: config.environment,
  });
});
router.use('/auth', authRoutes);
router.use('/addresses', addressRoutes);
router.use('/admin/dashboard', adminDashboardRoutes);
router.use('/admin/users', adminUserRoutes);
router.use('/commerce-types', commerceTypeCatalogRoutes);
router.use('/commerce', commerceCatalogRoutes);
router.use('/configurations', configurationRoutes);
router.use('/admin/commerce-types', adminCommerceTypeRoutes);
router.use('/categories', categoryRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/account', accountRoutes);
router.use('/delivery', deliveryRoutes);

module.exports = router;
