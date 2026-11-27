const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const {
  connectDatabase,
  disconnectDatabase,
} = require('../src/config/database');
const config = require('../src/config/environment');
const { getSeedConfig } = require('../src/config/seed');
const {
  Commerce,
  CommerceType,
  Configuration,
  Favorite,
  Order,
  Role,
  User,
} = require('../src/models');
const {
  CONFIGURATION_TYPES,
  USER_ROLES,
} = require('../src/constants/domain');

const withDemo = process.argv.includes('--with-demo');

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const checkSystemData = async (seedConfig) => {
  const roleNames = await Role.distinct('name');
  const expectedRoleNames = Object.values(USER_ROLES);

  assert(
    roleNames.length === expectedRoleNames.length &&
      expectedRoleNames.every((name) => roleNames.includes(name)),
    'The four required roles were not found.',
  );

  const admins = await User.find({ isDefaultAdmin: true })
    .select('+passwordHash')
    .populate('role', 'name');

  assert(admins.length === 1, 'Exactly one default admin is required.');

  const [admin] = admins;
  const passwordMatches = await bcrypt.compare(
    seedConfig.defaultAdmin.password,
    admin.passwordHash,
  );

  assert(admin.isActive, 'The default admin must be active.');
  assert(admin.role?.name === USER_ROLES.ADMIN, 'Default admin role is invalid.');
  assert(passwordMatches, 'The default admin password hash is invalid.');

  const itbis = await Configuration.findOne({ key: 'ITBIS' });

  assert(itbis, 'The ITBIS configuration is missing.');
  assert(
    itbis.type === CONFIGURATION_TYPES.NUMBER &&
      typeof itbis.value === 'number',
    'The ITBIS configuration must be numeric.',
  );
  assert(
    itbis.value >= 0 && itbis.value <= 100,
    'The ITBIS value must be between 0 and 100.',
  );
};

const checkDemoData = async () => {
  const demoUserNames = [
    'demo.client',
    'demo.delivery',
    'demo.commerce',
  ];
  const users = await User.find({ userName: { $in: demoUserNames } });

  assert(users.length === 3, 'The three demo users were not found.');
  assert(
    users.every((user) => user.isActive),
    'All demo users must be active.',
  );

  const commerceTypes = await CommerceType.countDocuments({
    name: { $in: ['Restaurant', 'Pharmacy', 'Supermarket'] },
  });
  assert(commerceTypes === 3, 'The demo commerce types are incomplete.');

  const commerceUser = users.find(
    (user) => user.userName === 'demo.commerce',
  );
  const client = users.find((user) => user.userName === 'demo.client');
  const commerce = await Commerce.findOne({ user: commerceUser._id });

  assert(commerce, 'The demo commerce is missing.');

  const favorite = await Favorite.findOne({
    client: client._id,
    commerce: commerce._id,
  });
  assert(favorite, 'The demo favorite is missing.');

  const orderIds = [
    new mongoose.Types.ObjectId('690000000000000000000001'),
    new mongoose.Types.ObjectId('690000000000000000000002'),
  ];
  const orders = await Order.find({ _id: { $in: orderIds } });

  assert(orders.length === 2, 'The demo orders are incomplete.');
};

const checkSeedData = async () => {
  const seedConfig = getSeedConfig({ withDemo });

  try {
    await connectDatabase();
    await checkSystemData(seedConfig);

    if (withDemo) {
      await checkDemoData();
    }

    console.log(`Environment: ${config.environment}`);
    console.log('System seed verified: roles, default admin, and ITBIS.');
    console.log(`Demo seed: ${withDemo ? 'verified' : 'not requested'}.`);
  } finally {
    await disconnectDatabase();
  }
};

checkSeedData().catch((error) => {
  console.error(`Seed verification failed: ${error.message}`);
  process.exitCode = 1;
});
