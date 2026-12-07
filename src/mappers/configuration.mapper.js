const toConfiguration = (configuration) => ({
  key: configuration.key,
  value: configuration.value,
  type: configuration.type,
  description: configuration.description,
  createdAt: configuration.createdAt,
  updatedAt: configuration.updatedAt,
});

module.exports = {
  toConfiguration,
};
