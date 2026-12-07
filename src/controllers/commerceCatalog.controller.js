const {
  toCatalogCommerce,
  toCatalogCommerceType,
  toCommerceCatalog,
} = require('../mappers/commerceCatalog.mapper');
const commerceCatalogService = require('../services/commerceCatalog.service');
const asyncHandler = require('../utils/asyncHandler');
const { pageResponse } = require('../utils/pagination');

const getCommerceTypes = asyncHandler(async (request, response) => {
  const page = await commerceCatalogService.listActiveCommerceTypes(
    request.query,
  );
  response.json(pageResponse(page.items.map(toCatalogCommerceType), page));
});

const getCommercesByType = asyncHandler(async (request, response) => {
  const page = await commerceCatalogService.listCommercesByType(
    request.user._id,
    request.query,
  );
  response.json(pageResponse(page.items.map(toCatalogCommerce), page));
});

const getCommerceCatalog = asyncHandler(async (request, response) => {
  const catalog = await commerceCatalogService.getCommerceCatalog(
    request.params.commerceId,
  );
  response.json({ data: toCommerceCatalog(catalog) });
});

module.exports = {
  getCommerceCatalog,
  getCommerceTypes,
  getCommercesByType,
};
