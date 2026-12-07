const { toConfiguration } = require('../mappers/configuration.mapper');
const configurationService = require('../services/configuration.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const listConfigurations = asyncHandler(async (request, response) => {
  const page = await configurationService.listConfigurations(request.query);
  response.json(pageResponse(page.items.map(toConfiguration), page));
});

const getConfiguration = asyncHandler(async (request, response) => {
  const configuration = await configurationService.getConfiguration(
    request.params.key,
  );
  response.json({ data: toConfiguration(configuration) });
});

const updateConfiguration = asyncHandler(async (request, response) => {
  const configuration = await configurationService.updateConfiguration(
    request.params.key,
    request.body.value,
  );
  response.json({ data: toConfiguration(configuration) });
});

module.exports = {
  getConfiguration,
  listConfigurations,
  updateConfiguration,
};
