const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');

const checkDatabase = async () => {
  try {
    const connection = await connectDatabase();
    const pingResult = await connection.db.admin().ping();

    console.log(`Environment: ${config.environment}`);
    console.log(`Database: ${connection.name}`);
    console.log(`MongoDB ping: ${pingResult.ok === 1 ? 'successful' : 'failed'}`);
  } finally {
    await disconnectDatabase();
  }
};

checkDatabase().catch((error) => {
  console.error(`MongoDB connection failed: ${error.name}`);
  process.exitCode = 1;
});
