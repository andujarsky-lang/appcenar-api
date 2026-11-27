const fs = require('node:fs');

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

module.exports = {
  removeFile,
};
