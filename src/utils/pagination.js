const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const paginationFrom = (query) => ({
  page: Number(query.page || 1),
  pageSize: Number(query.pageSize || 10),
});

const paginationMetadata = ({ page, pageSize, totalItems }) => ({
  page,
  pageSize,
  totalItems,
  totalPages: Math.ceil(totalItems / pageSize),
});

const sortFrom = (
  query,
  allowedFields,
  { field: defaultField, direction: defaultDirection = 'asc' },
) => {
  const field = allowedFields.includes(query.sortBy)
    ? query.sortBy
    : defaultField;
  const direction =
    (query.sortDirection || defaultDirection) === 'desc' ? -1 : 1;

  return { [field]: direction };
};

module.exports = {
  escapeRegex,
  paginationFrom,
  paginationMetadata,
  sortFrom,
};
