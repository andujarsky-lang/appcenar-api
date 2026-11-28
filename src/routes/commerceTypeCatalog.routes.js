const express = require('express');
const { query } = require('express-validator');
const controller = require('../controllers/commerceCatalog.controller');
const { USER_ROLES } = require('../constants/domain');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const common = require('../validators/common.validators');

const router = express.Router();
router.use(authenticate, authorize(USER_ROLES.CLIENT));

const listQuery = [
  ...common.pagination,
  query('search').optional().trim().isLength({ max: 100 }),
  query('sortBy').optional().isIn(['name', 'createdAt']),
  query('sortDirection').optional().isIn(['asc', 'desc']),
];

router.get('/', listQuery, validate, controller.getCommerceTypes);

module.exports = router;