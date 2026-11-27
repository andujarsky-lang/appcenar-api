const mongoose = require('mongoose');
const { ORDER_STATUSES } = require('../constants/domain');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: null,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  },
);

const addressSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    street: { type: String, required: true },
    sector: { type: String, required: true },
    city: { type: String, required: true },
    reference: { type: String, required: true },
  },
  {
    _id: false,
  },
);

const orderSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    commerce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commerce',
      required: true,
    },
    delivery: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    address: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Address',
      required: true,
    },
    addressSnapshot: {
      type: addressSnapshotSchema,
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: 'An order must contain at least one item.',
      },
    },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUSES),
      default: ORDER_STATUSES.PENDING,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    itbisPercentage: {
      type: Number,
      required: true,
      min: 0,
    },
    itbisAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'orders',
  },
);

orderSchema.index(
  { client: 1, status: 1, createdAt: -1 },
  { name: 'orders_by_client_status_date' },
);
orderSchema.index(
  { commerce: 1, status: 1, createdAt: -1 },
  { name: 'orders_by_commerce_status_date' },
);
orderSchema.index(
  { delivery: 1, status: 1, createdAt: -1 },
  { name: 'orders_by_delivery_status_date' },
);
orderSchema.index(
  { delivery: 1 },
  {
    name: 'unique_in_progress_order_per_delivery',
    unique: true,
    partialFilterExpression: {
      delivery: { $type: 'objectId' },
      status: ORDER_STATUSES.IN_PROGRESS,
    },
  },
);

module.exports = mongoose.model('Order', orderSchema);
