const mongoose = require('mongoose');
const { USER_ROLES } = require('../constants/domain');

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'roles',
  },
);

module.exports = mongoose.model('Role', roleSchema);
