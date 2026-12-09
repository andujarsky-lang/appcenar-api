const mongoose = require('mongoose');
const { CONFIGURATION_TYPES } = require('../constants/domain');

const configurationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(CONFIGURATION_TYPES),
      required: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'configurations',
  },
);

module.exports = mongoose.model('Configuration', configurationSchema);
