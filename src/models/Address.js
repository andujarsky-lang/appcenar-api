const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    street: {
      type: String,
      required: true,
      trim: true,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    reference: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'addresses',
  },
);

addressSchema.index(
  { client: 1, createdAt: -1 },
  { name: 'addresses_by_client_date' },
);

module.exports = mongoose.model('Address', addressSchema);
