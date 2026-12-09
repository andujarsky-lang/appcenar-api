const multer = require('multer');
const config = require('../config/environment');
const ApiError = require('../utils/ApiError');
const { removeFile } = require('../utils/files');

const notFound = (request, response, next) => {
  next(
    new ApiError(
      404,
      `Route not found: ${request.method} ${request.originalUrl}`,
    ),
  );
};

const formatMongooseErrors = (error) =>
  Object.values(error.errors).map((item) => ({
    field: item.path,
    message: item.message,
  }));

const errorHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  removeFile(request.file);

  let status = error.status || 500;
  let message = error.message || 'Internal server error.';
  let errors = error.errors;

  if (error instanceof multer.MulterError) {
    status = 400;
    message =
      error.code === 'LIMIT_FILE_SIZE'
        ? `The image exceeds ${config.uploads.maxImageSizeMb} MB.`
        : 'The uploaded file is invalid.';
  } else if (error.code === 11000) {
    status = 409;
    const fields = Object.keys(error.keyPattern || {});
    message = `A record already exists with the same ${fields.join(', ') || 'unique field'}.`;
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = 'The submitted data is invalid.';
    errors = formatMongooseErrors(error);
  } else if (error.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${error.path}.`;
  } else if (
    error.name === 'JsonWebTokenError' ||
    error.name === 'TokenExpiredError'
  ) {
    status = 401;
    message = 'The authentication token is invalid or expired.';
  } else if (error instanceof SyntaxError && error.status === 400) {
    status = 400;
    message = 'The request body contains invalid JSON.';
  }

  if (status >= 500) {
    console.error(error);
  }

  const canExposeInternalMessage = ['development', 'test'].includes(
    config.environment,
  );

  response.status(status).json({
    status,
    message:
      status >= 500 && !canExposeInternalMessage
        ? 'Internal server error.'
        : message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = {
  errorHandler,
  notFound,
};
