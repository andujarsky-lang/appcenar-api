const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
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
  },
  {
    timestamps: true,
    collection: 'favorites',
  },
);

favoriteSchema.index(
  { client: 1, commerce: 1 },
  { name: 'unique_favorite_per_client', unique: true },
);
favoriteSchema.index(
  { client: 1, createdAt: -1 },
  { name: 'favorites_by_client_date' },
);
favoriteSchema.index(
  { commerce: 1 },
  { name: 'favorites_by_commerce' },
);

module.exports = mongoose.model('Favorite', favoriteSchema);
