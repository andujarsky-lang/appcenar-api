const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const CONFLICT = 409;

// Marks a validation message as a uniqueness conflict (HTTP 409).
const conflict = (message) => ({ message, status: CONFLICT });

const validate = (request, response, next) => {
  const result = validationResult(request);

  if (result.isEmpty()) {
    next();
    return;
  }

  const details = result.array().map((error) => ({
    field: error.path,
    message: typeof error.msg === 'object' ? error.msg.message : error.msg,
    status: typeof error.msg === 'object' ? error.msg.status : 400,
  }));
  const errors = details.map(({ field, message }) => ({ field, message }));

  if (details.every((error) => error.status === CONFLICT)) {
    next(new ApiError(CONFLICT, 'The user name or email already exists.', errors));
    return;
  }

  next(new ApiError(400, 'The submitted data is invalid.', errors));
};

module.exports = validate;
module.exports.conflict = conflict;
