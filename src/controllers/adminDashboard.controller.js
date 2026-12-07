const adminDashboardService = require('../services/adminDashboard.service');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardMetrics = asyncHandler(async (request, response) => {
  response.json({ data: await adminDashboardService.getDashboardMetrics() });
});

module.exports = {
  getDashboardMetrics,
};
