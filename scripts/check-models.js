const models = require('../src/models');

const expectedCollections = [
  'addresses',
  'categories',
  'commerces',
  'commerceTypes',
  'configurations',
  'favorites',
  'orders',
  'products',
  'roles',
  'users',
].sort();

const actualCollections = Object.values(models)
  .map((model) => model.collection.name)
  .sort();

if (JSON.stringify(actualCollections) !== JSON.stringify(expectedCollections)) {
  throw new Error(
    `Unexpected collections.\nExpected: ${expectedCollections}\nActual: ${actualCollections}`,
  );
}

console.log(`Successfully compiled ${actualCollections.length} Mongoose models.`);
console.log(actualCollections.join(', '));
