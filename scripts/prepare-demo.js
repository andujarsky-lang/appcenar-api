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
const {
  Order,
  Role,
  User,
} = require('../src/models');
const {
  ORDER_STATUSES,
  USER_ROLES,
} = require('../src/constants/domain');

const reset = process.argv.includes('--reset');
const DEMO_DELIVERY = 'demo.delivery';

const getDeliveryUsers = async () => {
  const deliveryRole = await Role.findOne({
    name: USER_ROLES.DELIVERY,
  }).select('_id').lean();

  if (!deliveryRole) {
    throw new Error('The Delivery role was not found.');
  }

  return User.find({ role: deliveryRole._id, isActive: true })
    .select('userName isAvailable')
    .sort({ userName: 1 })
    .lean();
};

const getBusyDeliveryIds = async () => {
  const ids = await Order.distinct('delivery', {
    status: ORDER_STATUSES.IN_PROGRESS,
    delivery: { $ne: null },
  });

  return new Set(ids.map((id) => id.toString()));
};

// El seed marca a los repartidores demo como disponibles. Si un pedido quedó
// en progreso de una prueba anterior, el índice único impide asignarle otro.
// Este paso sincroniza la disponibilidad con los pedidos reales.
const syncDeliveryAvailability = async () => {
  const [deliveryUsers, busyIds] = await Promise.all([
    getDeliveryUsers(),
    getBusyDeliveryIds(),
  ]);

  for (const user of deliveryUsers) {
    const shouldBeAvailable = !busyIds.has(user._id.toString());

    if (user.isAvailable !== shouldBeAvailable) {
      await User.updateOne(
        { _id: user._id },
        { $set: { isAvailable: shouldBeAvailable } },
      );
    }
  }

  return { deliveryUsers, busyIds };
};

// Liberar al repartidor demo de pedidos en progreso abandonados en pruebas.
const releaseDemoDelivery = async (deliveryUser) => {
  const staleOrders = await Order.find({
    delivery: deliveryUser._id,
    status: ORDER_STATUSES.IN_PROGRESS,
  })
    .select('_id')
    .lean();

  if (staleOrders.length === 0) {
    return 0;
  }

  await Order.updateMany(
    { _id: { $in: staleOrders.map((order) => order._id) } },
    {
      $set: {
        status: ORDER_STATUSES.COMPLETED,
        completedAt: new Date(),
      },
    },
  );

  return staleOrders.length;
};

const prepareDemo = async () => {
  if (config.environment !== 'development') {
    throw new Error('Demo data can only be prepared in development.');
  }

  const seedConfig = getSeedConfig({ withDemo: true });

  await connectDatabase();
  await ensureDatabaseIndexes();

  const systemData = await seedSystemData(seedConfig);

  await seedDemoData({
    roles: systemData.roles,
    seedConfig,
  });

  const demoDelivery = await User.findOne({
    userName: DEMO_DELIVERY,
  }).select('_id userName isAvailable');

  if (!demoDelivery) {
    throw new Error('The demo delivery user was not found.');
  }

  let releasedOrders = 0;

  if (reset) {
    releasedOrders = await releaseDemoDelivery(demoDelivery);
  }

  const { deliveryUsers, busyIds } = await syncDeliveryAvailability();
  const demoDeliveryState = deliveryUsers.find(
    (user) => user.userName === DEMO_DELIVERY,
  );
  const ready = Boolean(demoDeliveryState?.isAvailable);

  console.log(`Environment: ${config.environment}`);
  console.log(`Database: ${config.mongodb.databaseName}`);
  console.log('Demo data: verified.');
  console.log(`Stale in-progress orders released: ${releasedOrders}.`);
  console.log('\nDemo accounts (password: DEMO_USER_PASSWORD):');
  console.log('  demo.client   -> /client/home');
  console.log('  demo.commerce -> /commerce/home');
  console.log('  demo.delivery -> /delivery/home');

  console.log('\nDelivery availability:');
  for (const user of deliveryUsers) {
    console.log(
      `  ${user.userName}: ${busyIds.has(user._id.toString()) ? 'busy' : 'available'}`,
    );
  }

  console.log(
    `\nDemo readiness: ${ready ? 'READY' : 'BLOCKED (run npm run demo:prepare)'}`,
  );

  if (!ready) {
    process.exitCode = 1;
  }
};

prepareDemo()
  .catch((error) => {
    console.error(`Demo preparation failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
