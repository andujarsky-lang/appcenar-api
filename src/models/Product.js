const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    commerce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commerce',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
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
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    image: {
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
    collection: 'products',
  },
);

productSchema.index(
  { commerce: 1, category: 1, isActive: 1, createdAt: -1 },
  { name: 'products_by_commerce_category_status_date' },
);
productSchema.index(
  { name: 'text', description: 'text' },
  {
    name: 'product_search',
    weights: { name: 5, description: 1 },
  },
);

module.exports = mongoose.model('Product', productSchema);
