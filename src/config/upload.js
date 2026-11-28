const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const config = require('./environment');
const ApiError = require('../utils/ApiError');

const uploadRoot = path.resolve(__dirname, '..', '..', 'uploads');
const supportedFolders = new Set([
  'users',
  'commerces',
  'commerce-types',
  'products',
]);
const extensionsByMimeType = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const uploader = (folder) => {
  if (!supportedFolders.has(folder)) {
    throw new Error(`Unsupported upload folder: ${folder}`);
  }

  const destination = path.join(uploadRoot, folder);
  fs.mkdirSync(destination, { recursive: true });

  const storage = multer.diskStorage({
    destination,
    filename: (request, file, callback) => {
      const extension = extensionsByMimeType.get(file.mimetype);
      callback(null, `${crypto.randomUUID()}${extension}`);
    },
  });

  return multer({
    storage,
    limits: {
      files: 1,
      fileSize: config.uploads.maxImageSizeMb * 1024 * 1024,
    },
    fileFilter: (request, file, callback) => {
      if (!extensionsByMimeType.has(file.mimetype)) {
        callback(
          new ApiError(
            400,
            'Only JPG, PNG, and WEBP images are allowed.',
          ),
        );
        return;
      }

      callback(null, true);
    },
  });
};

module.exports = {
  uploadRoot,
  uploader,
};
