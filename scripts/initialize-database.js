const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');
const models = require('../src/models');

const initializeDatabase = async () => {
  try {
    const connection = await connectDatabase();
    const modelList = Object.values(models).sort((left, right) =>
      left.collection.name.localeCompare(right.collection.name),
    );
    const expectedNames = modelList.map((model) => model.collection.name);
    const collections = await connection.db
      .listCollections({}, { nameOnly: true })
      .toArray();
    const existingNames = new Set(
      collections.map((collection) => collection.name),
    );

    console.log(`Environment: ${config.environment}`);
    console.log(`Database: ${connection.name}`);

    for (const model of modelList) {
      const collectionName = model.collection.name;

      if (existingNames.has(collectionName)) {
        console.log(`Existing collection: ${collectionName}`);
        continue;
      }

      await model.createCollection();
      console.log(`Created collection: ${collectionName}`);
    }

    const finalCollections = await connection.db
      .listCollections({}, { nameOnly: true })
      .toArray();
    const finalNames = new Set(
      finalCollections.map((collection) => collection.name),
    );
    const missingNames = expectedNames.filter((name) => !finalNames.has(name));

    if (missingNames.length > 0) {
      throw new Error(`Missing collections: ${missingNames.join(', ')}`);
    }

    console.log(`Verified ${expectedNames.length} AppCenar collections.`);
  } finally {
    await disconnectDatabase();
  }
};

initializeDatabase().catch((error) => {
  console.error(`Database initialization failed: ${error.message}`);
  process.exitCode = 1;
});
