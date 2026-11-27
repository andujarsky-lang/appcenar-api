const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (request, response, next) => {
  const result = validationResult(request);

  if (result.isEmpty()) {
    next();
    return;
  }

  const errors = result.array().map((error) => ({
    field: error.path,
    message: error.msg,
  }));

  next(new ApiError(400, 'The submitted data is invalid.', errors));
};

module.exports = validate;
