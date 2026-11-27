const mongoose = require('mongoose');

const commerceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    commerceType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommerceType',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    openingTime: {
      type: String,
      required: true,
      trim: true,
    },
    closingTime: {
      type: String,
      required: true,
      trim: true,
    },
    logo: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'commerces',
  },
);

commerceSchema.index(
  { commerceType: 1, name: 1 },
  { name: 'commerces_by_type_name' },
);
commerceSchema.index(
  { name: 'text', description: 'text' },
  {
    name: 'commerce_search',
    weights: { name: 5, description: 1 },
  },
);

module.exports = mongoose.model('Commerce', commerceSchema);
