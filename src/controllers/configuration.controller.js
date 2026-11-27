const { Configuration } = require('../models');
const { coerceConfigurationValue } = require('../services/configuration.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const sortableFields = ['key', 'type', 'createdAt', 'updatedAt'];

const publicConfiguration = (configuration) => ({
  key: configuration.key,
  value: configuration.value,
  type: configuration.type,
  description: configuration.description,
  createdAt: configuration.createdAt,
  updatedAt: configuration.updatedAt,
});

const listConfigurations = asyncHandler(async (request, response) => {
  const { page, pageSize } = paginationFrom(request.query);
  const filter = {};

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [{ key: search }, { description: search }];
  }

  const [configurations, totalItems] = await Promise.all([
    Configuration.find(filter)
      .sort(
        sortFrom(request.query, sortableFields, {
          field: 'key',
          direction: 'asc',
        }),
      )
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Configuration.countDocuments(filter),
  ]);

  response.json({
    data: configurations.map(publicConfiguration),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getConfiguration = asyncHandler(async (request, response) => {
  const key = request.params.key.toUpperCase();
  const configuration = await Configuration.findOne({ key }).lean();

  if (!configuration) {
    throw new ApiError(404, 'Configuration was not found.');
  }

  response.json({ data: publicConfiguration(configuration) });
});

const updateConfiguration = asyncHandler(async (request, response) => {
  const key = request.params.key.toUpperCase();
  const configuration = await Configuration.findOne({ key });

  if (!configuration) {
    throw new ApiError(404, 'Configuration was not found.');
  }

  configuration.value = coerceConfigurationValue(
    configuration,
    request.body.value,
  );
  await configuration.save();

  response.json({ data: publicConfiguration(configuration) });
});

module.exports = {
  getConfiguration,
  listConfigurations,
  updateConfiguration,
};
