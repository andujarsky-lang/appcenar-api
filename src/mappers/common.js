// Returns the string id of a populated document or a raw ObjectId.
const idOf = (value) => (value?._id || value)?.toString() || null;

const isoDate = (value) => (value ? new Date(value).toISOString() : value);

module.exports = {
  idOf,
  isoDate,
};
