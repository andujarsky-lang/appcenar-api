const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    commerce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commerce',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'categories',
  },
);

categorySchema.index(
  { commerce: 1, name: 1 },
  { name: 'unique_category_name_per_commerce', unique: true },
);
categorySchema.index(
  { commerce: 1, isActive: 1, createdAt: -1 },
  { name: 'categories_by_commerce_status_date' },
);
categorySchema.index(
  { name: 'text', description: 'text' },
  {
    name: 'category_search',
    weights: { name: 5, description: 1 },
  },
);

module.exports = mongoose.model('Category', categorySchema);
