const { USER_ROLES } = require('../constants/domain');
const { CommerceType } = require('../models');
const {
  deleteCommerceTypeCascade,
} = require('../services/commerceType.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeStoredFiles } = require('../utils/files');
const {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
} = require('../utils/pagination');

const sortableFields = ['name', 'isActive', 'createdAt', 'updatedAt'];

const publicCommerceType = (commerceType) => ({
  id: commerceType._id.toString(),
  name: commerceType.name,
  description: commerceType.description,
  icon: commerceType.icon,
  isActive: commerceType.isActive,
  createdAt: commerceType.createdAt,
  updatedAt: commerceType.updatedAt,
});

const listCommerceTypes = asyncHandler(async (request, response) => {
  const { page, pageSize } = paginationFrom(request.query);
  const filter = {};
  const isClient = request.user.role.name === USER_ROLES.CLIENT;

  if (isClient) {
    filter.isActive = true;
  } else if (request.query.isActive !== undefined) {
    filter.isActive = request.query.isActive === 'true';
  }

  if (request.query.search) {
    const search = new RegExp(escapeRegex(request.query.search.trim()), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }

  const [commerceTypes, totalItems] = await Promise.all([
    CommerceType.find(filter)
      .sort(
        sortFrom(request.query, sortableFields, {
          field: 'name',
          direction: 'asc',
        }),
      )
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    CommerceType.countDocuments(filter),
  ]);

  response.json({
    data: commerceTypes.map(publicCommerceType),
    pagination: paginationMetadata({ page, pageSize, totalItems }),
  });
});

const getCommerceType = asyncHandler(async (request, response) => {
  const filter = { _id: request.params.id };

  if (request.user.role.name === USER_ROLES.CLIENT) {
    filter.isActive = true;
  }

  const commerceType = await CommerceType.findOne(filter).lean();

  if (!commerceType) {
    throw new ApiError(404, 'Commerce type was not found.');
  }

  response.json({ data: publicCommerceType(commerceType) });
});

const createCommerceType = asyncHandler(async (request, response) => {
  const commerceType = await CommerceType.create({
    name: request.body.name,
    description: request.body.description,
    icon: `/uploads/commerce-types/${request.file.filename}`,
  });

  response.status(201).json({ data: publicCommerceType(commerceType) });
});

const updateCommerceType = asyncHandler(async (request, response) => {
  const commerceType = await CommerceType.findById(request.params.id);

  if (!commerceType) {
    throw new ApiError(404, 'Commerce type was not found.');
  }

  const previousIcon = commerceType.icon;
  commerceType.name = request.body.name;

  if (request.body.description !== undefined) {
    commerceType.description = request.body.description;
  }

  if (request.file) {
    commerceType.icon = `/uploads/commerce-types/${request.file.filename}`;
  }

  await commerceType.save();

  if (request.file) {
    await removeStoredFiles([previousIcon]);
  }

  response.json({ data: publicCommerceType(commerceType) });
});

const deleteCommerceType = asyncHandler(async (request, response) => {
  await deleteCommerceTypeCascade(request.params.id);
  response.status(204).end();
});

module.exports = {
  createCommerceType,
  deleteCommerceType,
  getCommerceType,
  listCommerceTypes,
  updateCommerceType,
};
