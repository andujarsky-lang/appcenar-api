const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');

const checkDatabase = async () => {
  try {
    const connection = await connectDatabase();

    console.log(`Environment: ${config.environment}`);
    console.log(`Database: ${connection.name}`);
    console.log('MongoDB connection successful.');
  } finally {
    await disconnectDatabase();
  }
};

checkDatabase().catch((error) => {
  console.error(`MongoDB connection failed: ${error.name}`);
  process.exitCode = 1;
});
