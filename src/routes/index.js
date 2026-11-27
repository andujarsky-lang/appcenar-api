const express = require('express');
const config = require('../config/environment');
const adminCommerceTypeRoutes = require('./adminCommerceType.routes');
const authRoutes = require('./auth.routes');
const configurationRoutes = require('./configuration.routes');

const router = express.Router();

router.get('/health', (request, response) => {
  response.json({
    status: 'ok',
    environment: config.environment,
  });
});
router.use('/auth', authRoutes);
router.use('/configurations', configurationRoutes);
router.use('/admin/commerce-types', adminCommerceTypeRoutes);

module.exports = router;
