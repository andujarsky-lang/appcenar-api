const fs = require('node:fs');
const path = require('node:path');
const config = require('../config/environment');

const uploadRoot = config.uploads.directory;

const removeFile = (file) => {
  if (!file?.path) {
    return;
  }

  fs.unlink(file.path, (error) => {
    if (error && error.code !== 'ENOENT') {
      console.error(`Could not remove uploaded file: ${error.message}`);
    }
  });
};

const storedFilePath = (storedPath) => {
  if (
    typeof storedPath !== 'string' ||
    !storedPath.startsWith('/uploads/')
  ) {
    return null;
  }

  const relativePath = storedPath
    .slice('/uploads/'.length)
    .replaceAll('/', path.sep);
  const absolutePath = path.resolve(uploadRoot, relativePath);

  if (!absolutePath.startsWith(`${uploadRoot}${path.sep}`)) {
    return null;
  }

  return absolutePath;
};

const removeStoredFiles = async (storedPaths) => {
  const paths = [...new Set(storedPaths)]
    .map(storedFilePath)
    .filter(Boolean);

  await Promise.all(
    paths.map(async (filePath) => {
      try {
        await fs.promises.unlink(filePath);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error(`Could not remove stored file: ${error.message}`);
        }
      }
    }),
  );
};

// Public path stored in MongoDB for a file saved by Multer.
const storedPathFor = (folder, file) =>
  file ? `/uploads/${folder}/${file.filename}` : null;

module.exports = {
  storedPathFor,
  removeFile,
  removeStoredFiles,
};
