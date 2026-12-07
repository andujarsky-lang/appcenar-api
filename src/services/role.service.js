const { Role } = require('../models');
const ApiError = require('../utils/ApiError');

const findRoleByName = async (name, session = null) => {
  const role = await Role.findOne({ name }).session(session);

  if (!role) {
    throw new ApiError(
      503,
      `The ${name} role is not initialized in the database.`,
    );
  }

  return role;
};

module.exports = {
  findRoleByName,
};
