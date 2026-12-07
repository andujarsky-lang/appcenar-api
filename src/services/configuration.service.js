const { CONFIGURATION_TYPES } = require('../constants/domain');
const { Configuration } = require('../models');
const ApiError = require('../utils/ApiError');
const { findPage, searchRegex } = require('../utils/pagination');

const notFound = () => new ApiError(404, 'Configuration was not found.');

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

const listConfigurations = (query) => {
  const search = searchRegex(query.search);

  return findPage(Configuration, {
    filter: search ? { $or: [{ key: search }, { description: search }] } : {},
    query,
    sortableFields: ['key', 'type', 'createdAt', 'updatedAt'],
    defaultSort: { field: 'key', direction: 'asc' },
  });
};

const getConfiguration = async (key) => {
  const configuration = await Configuration.findOne({
    key: key.toUpperCase(),
  }).lean();

  if (!configuration) {
    throw notFound();
  }

  return configuration;
};

/** The new value must match the type stored for that configuration. */
const updateConfiguration = async (key, value) => {
  const configuration = await Configuration.findOne({
    key: key.toUpperCase(),
  });

  if (!configuration) {
    throw notFound();
  }

  configuration.value = coerceConfigurationValue(configuration, value);
  await configuration.save();

  return configuration;
};

/** Current ITBIS percentage used to calculate new orders. */
const getItbisPercentage = async () => {
  const configuration = await Configuration.findOne({ key: 'ITBIS' }).lean();
  const percentage = Number(configuration?.value);

  if (!configuration || !Number.isFinite(percentage)) {
    throw new ApiError(500, 'The ITBIS configuration is unavailable.');
  }

  return percentage;
};

module.exports = {
  coerceConfigurationValue,
  getConfiguration,
  getItbisPercentage,
  listConfigurations,
  updateConfiguration,
};
