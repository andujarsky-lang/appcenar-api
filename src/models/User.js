const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      trim: true,
      default: null,
    },
    lastName: {
      type: String,
      trim: true,
      default: null,
    },
    userName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    // Cédula; required for administrators created from the web app.
    identityCard: {
      type: String,
      trim: true,
      default: null,
    },
    profileImage: {
      type: String,
      default: null,
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: false,
    },
    isDefaultAdmin: {
      type: Boolean,
      default: false,
      immutable: true,
    },
    activationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    activationTokenExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  },
);

userSchema.index(
  { role: 1, isActive: 1, createdAt: -1 },
  { name: 'users_by_role_status_date' },
);
userSchema.index(
  { role: 1, isActive: 1, isAvailable: 1, createdAt: 1 },
  { name: 'available_deliveries' },
);
userSchema.index(
  { isDefaultAdmin: 1 },
  {
    name: 'unique_default_admin',
    unique: true,
    partialFilterExpression: { isDefaultAdmin: true },
  },
);
userSchema.index(
  { activationTokenHash: 1 },
  {
    name: 'unique_activation_token',
    unique: true,
    partialFilterExpression: { activationTokenHash: { $type: 'string' } },
  },
);
userSchema.index(
  {
    firstName: 'text',
    lastName: 'text',
    userName: 'text',
    email: 'text',
  },
  {
    name: 'user_search',
    weights: {
      userName: 5,
      email: 4,
      firstName: 2,
      lastName: 2,
    },
  },
);

module.exports = mongoose.model('User', userSchema);
