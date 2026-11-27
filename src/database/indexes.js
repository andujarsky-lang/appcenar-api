const models = require('../models');

const getExpectedIndexes = (model) =>
  model.schema.indexes().map(([keys, options]) => ({
    name:
      options.name ||
      Object.entries(keys)
        .map(([field, direction]) => `${field}_${direction}`)
        .join('_'),
    options,
  }));

const ensureDatabaseIndexes = async ({ log = false } = {}) => {
  const modelList = Object.values(models).sort((left, right) =>
    left.collection.name.localeCompare(right.collection.name),
  );
  const summary = [];

  for (const model of modelList) {
    await model.createIndexes();

    const actualIndexes = await model.collection.indexes();
    const actualByName = new Map(
      actualIndexes.map((index) => [index.name, index]),
    );
    const expectedIndexes = getExpectedIndexes(model);
    const missingNames = expectedIndexes
      .filter((index) => !actualByName.has(index.name))
      .map((index) => index.name);

    if (missingNames.length > 0) {
      throw new Error(
        `Missing indexes in ${model.collection.name}: ${missingNames.join(', ')}`,
      );
    }

    for (const expected of expectedIndexes) {
      const actual = actualByName.get(expected.name);

      if (expected.options.unique && !actual.unique) {
        throw new Error(
          `Index ${expected.name} in ${model.collection.name} must be unique.`,
        );
      }

      if (
        expected.options.partialFilterExpression &&
        JSON.stringify(expected.options.partialFilterExpression) !==
          JSON.stringify(actual.partialFilterExpression)
      ) {
        throw new Error(
          `Index ${expected.name} in ${model.collection.name} has an invalid partial filter.`,
        );
      }
    }

    const result = {
      collection: model.collection.name,
      indexes: actualIndexes.length,
    };

    summary.push(result);

    if (log) {
      console.log(
        `Verified indexes: ${result.collection} (${result.indexes}, including _id)`,
      );
    }
  }

  return summary;
};

module.exports = {
  ensureDatabaseIndexes,
};
