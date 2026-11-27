const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');
const { ensureDatabaseIndexes } = require('../src/database/indexes');

const createIndexes = async () => {
  try {
    await connectDatabase();

    console.log(`Environment: ${config.environment}`);
    console.log(`Database: ${config.mongodb.databaseName}`);

    const summary = await ensureDatabaseIndexes({ log: true });
    const total = summary.reduce((sum, item) => sum + item.indexes, 0);

    console.log(
      `Verified ${total} indexes across ${summary.length} collections.`,
    );
  } finally {
    await disconnectDatabase();
  }
};

createIndexes().catch((error) => {
  console.error(`Index creation failed: ${error.message}`);
  process.exitCode = 1;
});
