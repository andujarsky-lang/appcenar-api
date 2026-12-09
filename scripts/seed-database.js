const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');
const { getSeedConfig } = require('../src/config/seed');
const { ensureDatabaseIndexes } = require('../src/database/indexes');
const {
  seedSystemData,
} = require('../src/database/seeders/systemSeeder');
const {
  seedDemoData,
} = require('../src/database/seeders/demoSeeder');

const withDemo = process.argv.includes('--with-demo');

const seedDatabase = async () => {
  if (withDemo && config.environment !== 'development') {
    throw new Error('Demo data can only be seeded in development.');
  }

  const seedConfig = getSeedConfig({ withDemo });

  try {
    await connectDatabase();
    await ensureDatabaseIndexes();

    const systemData = await seedSystemData(seedConfig);

    if (withDemo) {
      await seedDemoData({
        roles: systemData.roles,
        seedConfig,
      });
    }

    console.log(`Environment: ${config.environment}`);
    console.log(`Database: ${config.mongodb.databaseName}`);
    console.log('System data verified: 4 roles, default admin, and ITBIS.');
    console.log(`Demo data: ${withDemo ? 'verified' : 'not requested'}.`);
  } finally {
    await disconnectDatabase();
  }
};

seedDatabase().catch((error) => {
  console.error(`Database seeding failed: ${error.message}`);
  process.exitCode = 1;
});
