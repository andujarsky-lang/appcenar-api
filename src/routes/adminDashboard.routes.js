const express = require('express');
const controller = require('../controllers/adminDashboard.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.ADMIN));

/**
 * @openapi
 * /api/admin/dashboard:
 *   get:
 *     tags: [Admin Dashboard]
 *     summary: Get dashboard metrics
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard metrics.
 *       401:
 *         description: Authentication is required.
 *       403:
 *         description: Admin role is required.
 */
router.get('/', controller.getDashboardMetrics);

module.exports = router;