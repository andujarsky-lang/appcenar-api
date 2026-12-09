const USER_ROLES = Object.freeze({
  ADMIN: 'Admin',
  CLIENT: 'Client',
  DELIVERY: 'Delivery',
  COMMERCE: 'Commerce',
});

const ORDER_STATUSES = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'InProgress',
  COMPLETED: 'Completed',
});

const CONFIGURATION_TYPES = Object.freeze({
  NUMBER: 'number',
  STRING: 'string',
  BOOLEAN: 'boolean',
});

module.exports = {
  USER_ROLES,
  ORDER_STATUSES,
  CONFIGURATION_TYPES,
};
