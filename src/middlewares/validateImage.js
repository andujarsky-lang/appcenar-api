const fs = require('node:fs/promises');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const detectImageType = (buffer) => {
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (isJpeg) {
    return 'image/jpeg';
  }

  if (isPng) {
    return 'image/png';
  }

  if (isWebp) {
    return 'image/webp';
  }

  return null;
};

const validateImage = asyncHandler(async (request, response, next) => {
  if (!request.file) {
    next();
    return;
  }

  const file = await fs.open(request.file.path, 'r');
  const header = Buffer.alloc(12);

  try {
    const { bytesRead } = await file.read(header, 0, header.length, 0);
    const detectedType = detectImageType(header.subarray(0, bytesRead));

    if (detectedType !== request.file.mimetype) {
      throw new ApiError(
        400,
        'The uploaded file content does not match a supported image format.',
      );
    }
  } finally {
    await file.close();
  }

  next();
});

module.exports = validateImage;
