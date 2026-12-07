const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Case-insensitive "contains" matcher for the optional search parameter.
const searchRegex = (search) =>
  typeof search === 'string' && search.trim()
    ? new RegExp(escapeRegex(search.trim()), 'i')
    : null;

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

/**
 * Runs a paginated, sorted query and its total count.
 * Returns { items, page, pageSize, totalItems }.
 */
const findPage = async (
  Model,
  { filter, query, sortableFields, defaultSort, populate = [], lean = true },
) => {
  const { page, pageSize } = paginationFrom(query);
  let finder = Model.find(filter)
    .sort(sortFrom(query, sortableFields, defaultSort))
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  populate.forEach((entry) => {
    finder = finder.populate(entry);
  });

  if (lean) {
    finder = finder.lean();
  }

  const [items, totalItems] = await Promise.all([
    finder,
    Model.countDocuments(filter),
  ]);

  return { items, page, pageSize, totalItems };
};

// Standard JSON body for paginated listings.
const pageResponse = (data, { page, pageSize, totalItems }) => ({
  data,
  pagination: paginationMetadata({ page, pageSize, totalItems }),
});

module.exports = {
  escapeRegex,
  findPage,
  pageResponse,
  paginationFrom,
  paginationMetadata,
  searchRegex,
  sortFrom,
};
