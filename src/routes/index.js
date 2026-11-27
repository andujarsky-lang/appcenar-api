const express = require('express');
const config = require('../config/environment');
const authRoutes = require('./auth.routes');

const router = express.Router();

router.get('/health', (request, response) => {
  response.json({
    status: 'ok',
    environment: config.environment,
  });
});
router.use('/auth', authRoutes);

module.exports = router;
