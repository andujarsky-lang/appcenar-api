const { CONFIGURATION_TYPES } = require('../constants/domain');
const ApiError = require('../utils/ApiError');

const invalidValue = (key, type) =>
  new ApiError(400, `Configuration ${key} requires a valid ${type} value.`);

const coerceConfigurationValue = (configuration, input) => {
  const { key, type } = configuration;

  if (type === CONFIGURATION_TYPES.NUMBER) {
    const value =
      typeof input === 'string' && input.trim() !== ''
        ? Number(input)
        : input;

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw invalidValue(key, 'number');
    }

    if (key === 'ITBIS' && (value < 0 || value > 100)) {
      throw new ApiError(
        400,
        'Configuration ITBIS must be between 0 and 100.',
      );
    }

    return value;
  }

  if (type === CONFIGURATION_TYPES.BOOLEAN) {
    if (typeof input === 'boolean') {
      return input;
    }

    if (
      typeof input === 'string' &&
      ['true', 'false'].includes(input.toLowerCase())
    ) {
      return input.toLowerCase() === 'true';
    }

    throw invalidValue(key, 'boolean');
  }

  if (type === CONFIGURATION_TYPES.STRING) {
    if (typeof input !== 'string' || input.trim() === '') {
      throw invalidValue(key, 'string');
    }

    return input.trim();
  }

  throw new ApiError(
    500,
    `Configuration ${key} has an unsupported stored type.`,
  );
};

module.exports = {
  coerceConfigurationValue,
};
