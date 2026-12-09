const { USER_ROLES } = require('../constants/domain');
const { toCommerceType } = require('../mappers/commerceType.mapper');
const commerceTypeService = require('../services/commerceType.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const visibility = (request) => ({
  onlyActive: request.user.role.name === USER_ROLES.CLIENT,
});

const listCommerceTypes = asyncHandler(async (request, response) => {
  const page = await commerceTypeService.listCommerceTypes(
    request.query,
    visibility(request),
  );
  response.json(pageResponse(page.items.map(toCommerceType), page));
});

const getCommerceType = asyncHandler(async (request, response) => {
  const commerceType = await commerceTypeService.getCommerceType(
    request.params.id,
    visibility(request),
  );
  response.json({ data: toCommerceType(commerceType) });
});

const createCommerceType = asyncHandler(async (request, response) => {
  const commerceType = await commerceTypeService.createCommerceType(
    request.body,
    request.file,
  );
  response.status(201).json({ data: toCommerceType(commerceType) });
});

const updateCommerceType = asyncHandler(async (request, response) => {
  const commerceType = await commerceTypeService.updateCommerceType(
    request.params.id,
    request.body,
    request.file,
  );
  response.json({ data: toCommerceType(commerceType) });
});

const deleteCommerceType = asyncHandler(async (request, response) => {
  await commerceTypeService.deleteCommerceTypeCascade(request.params.id);
  response.status(204).end();
});

module.exports = {
  createCommerceType,
  deleteCommerceType,
  getCommerceType,
  listCommerceTypes,
  updateCommerceType,
};
