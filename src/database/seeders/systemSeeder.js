const bcrypt = require('bcryptjs');
const {
  Configuration,
  Role,
  User,
} = require('../../models');
const {
  CONFIGURATION_TYPES,
  USER_ROLES,
} = require('../../constants/domain');

const roleSeeds = [
  {
    name: USER_ROLES.ADMIN,
    description: 'Manages users, configurations, and commerce types.',
  },
  {
    name: USER_ROLES.CLIENT,
    description: 'Browses commerces and creates orders.',
  },
  {
    name: USER_ROLES.DELIVERY,
    description: 'Delivers assigned orders.',
  },
  {
    name: USER_ROLES.COMMERCE,
    description: 'Manages a commerce catalog and its orders.',
  },
];

const seedRoles = async () => {
  const roles = {};

  for (const seed of roleSeeds) {
    const role = await Role.findOneAndUpdate(
      { name: seed.name },
      { $set: { description: seed.description } },
      {
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
        upsert: true,
      },
    );

    roles[seed.name] = role;
  }

  return roles;
};

const seedDefaultAdmin = async ({ roles, seedConfig }) => {
  const adminData = seedConfig.defaultAdmin;
  let admin = await User.findOne({ isDefaultAdmin: true });

  if (!admin) {
    const conflictingUser = await User.findOne({
      $or: [
        { userName: adminData.userName },
        { email: adminData.email },
      ],
    });

    if (conflictingUser) {
      throw new Error(
        'The default admin username or email belongs to another user.',
      );
    }

    const passwordHash = await bcrypt.hash(
      adminData.password,
      seedConfig.bcryptRounds,
    );

    admin = await User.create({
      firstName: adminData.firstName,
      lastName: adminData.lastName,
      userName: adminData.userName,
      email: adminData.email,
      passwordHash,
      phone: adminData.phone,
      identityCard: adminData.identityCard,
      role: roles[USER_ROLES.ADMIN]._id,
      isActive: true,
      isAvailable: false,
      isDefaultAdmin: true,
    });

    return admin;
  }

  admin.firstName = adminData.firstName;
  admin.lastName = adminData.lastName;
  admin.userName = adminData.userName;
  admin.email = adminData.email;
  admin.phone = adminData.phone;
  if (adminData.identityCard) {
    admin.identityCard = adminData.identityCard;
  }
  admin.role = roles[USER_ROLES.ADMIN]._id;
  admin.isActive = true;
  admin.isAvailable = false;

  // Keep the stored password in sync with DEFAULT_ADMIN_PASSWORD.
  const current = await User.findById(admin._id).select('+passwordHash');

  if (!(await bcrypt.compare(adminData.password, current.passwordHash))) {
    admin.passwordHash = await bcrypt.hash(
      adminData.password,
      seedConfig.bcryptRounds,
    );
  }

  await admin.save();

  return admin;
};

const seedItbis = async () => {
  const existingItbis = await Configuration.findOne({ key: 'ITBIS' });

  if (existingItbis) {
    if (
      existingItbis.type !== CONFIGURATION_TYPES.NUMBER ||
      typeof existingItbis.value !== 'number'
    ) {
      throw new Error('The existing ITBIS configuration is not numeric.');
    }

    return existingItbis;
  }

  return Configuration.create({
    key: 'ITBIS',
    value: 18,
    type: CONFIGURATION_TYPES.NUMBER,
    description: 'Tax percentage applied to new orders.',
  });
};

const seedSystemData = async (seedConfig) => {
  const roles = await seedRoles();
  const defaultAdmin = await seedDefaultAdmin({ roles, seedConfig });
  const itbis = await seedItbis();

  return {
    roles,
    defaultAdmin,
    itbis,
  };
};

module.exports = {
  seedSystemData,
};
