const mongoose = require('mongoose');

const commerceTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    icon: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'commerceTypes',
  },
);

commerceTypeSchema.index(
  { isActive: 1, name: 1 },
  { name: 'active_commerce_types_by_name' },
);
commerceTypeSchema.index(
  { name: 'text', description: 'text' },
  {
    name: 'commerce_type_search',
    weights: { name: 5, description: 1 },
  },
);

module.exports = mongoose.model('CommerceType', commerceTypeSchema);
