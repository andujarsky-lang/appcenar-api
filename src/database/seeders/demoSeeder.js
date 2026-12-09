const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const {
  Address,
  Category,
  Commerce,
  CommerceType,
  Favorite,
  Order,
  Product,
  User,
} = require('../../models');
const {
  ORDER_STATUSES,
  USER_ROLES,
} = require('../../constants/domain');

const imageUrl = (label) =>
  `https://placehold.co/600x400?text=${encodeURIComponent(label)}`;

const ensureDemoUser = async ({
  data,
  role,
  passwordHash,
}) => {
  let user = await User.findOne({ userName: data.userName });

  if (!user) {
    user = await User.create({
      ...data,
      passwordHash,
      role: role._id,
    });

    return user;
  }

  user.firstName = data.firstName;
  user.lastName = data.lastName;
  user.email = data.email;
  user.phone = data.phone;
  user.profileImage = data.profileImage;
  user.role = role._id;
  user.isActive = data.isActive;
  user.isAvailable = data.isAvailable;

  await user.save();

  return user;
};

const ensureCommerceType = (data) =>
  CommerceType.findOneAndUpdate(
    { name: data.name },
    { $set: data },
    {
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    },
  );

const ensureCategory = ({ commerce, name, description }) =>
  Category.findOneAndUpdate(
    { commerce: commerce._id, name },
    {
      $set: {
        description,
        isActive: true,
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    },
  );

const ensureProduct = ({
  commerce,
  category,
  name,
  description,
  price,
}) =>
  Product.findOneAndUpdate(
    { commerce: commerce._id, name },
    {
      $set: {
        category: category._id,
        description,
        price,
        image: imageUrl(name),
        isActive: true,
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    },
  );

const seedDemoData = async ({ roles, seedConfig }) => {
  const passwordHash = await bcrypt.hash(
    seedConfig.demoUserPassword,
    seedConfig.bcryptRounds,
  );

  const client = await ensureDemoUser({
    role: roles[USER_ROLES.CLIENT],
    passwordHash,
    data: {
      firstName: 'Ana',
      lastName: 'Pérez',
      userName: 'demo.client',
      email: 'client@appcenar.demo',
      phone: '8095550101',
      profileImage: imageUrl('Demo Client'),
      isActive: true,
      isAvailable: false,
    },
  });

  const delivery = await ensureDemoUser({
    role: roles[USER_ROLES.DELIVERY],
    passwordHash,
    data: {
      firstName: 'Luis',
      lastName: 'Gómez',
      userName: 'demo.delivery',
      email: 'delivery@appcenar.demo',
      phone: '8095550102',
      profileImage: imageUrl('Demo Delivery'),
      isActive: true,
      isAvailable: true,
    },
  });

  const commerceUser = await ensureDemoUser({
    role: roles[USER_ROLES.COMMERCE],
    passwordHash,
    data: {
      firstName: null,
      lastName: null,
      userName: 'demo.commerce',
      email: 'commerce@appcenar.demo',
      phone: '8095550103',
      profileImage: null,
      isActive: true,
      isAvailable: false,
    },
  });

  const restaurantType = await ensureCommerceType({
    name: 'Restaurant',
    description: 'Prepared meals and beverages.',
    icon: imageUrl('Restaurant'),
    isActive: true,
  });
  await ensureCommerceType({
    name: 'Pharmacy',
    description: 'Medicines and personal care products.',
    icon: imageUrl('Pharmacy'),
    isActive: true,
  });
  await ensureCommerceType({
    name: 'Supermarket',
    description: 'Groceries and household products.',
    icon: imageUrl('Supermarket'),
    isActive: true,
  });

  const commerce = await Commerce.findOneAndUpdate(
    { user: commerceUser._id },
    {
      $set: {
        commerceType: restaurantType._id,
        name: 'Sabor Criollo',
        description: 'Traditional Dominican food.',
        phone: '8095550200',
        openingTime: '08:00',
        closingTime: '22:00',
        logo: imageUrl('Sabor Criollo'),
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    },
  );

  const mainDishes = await ensureCategory({
    commerce,
    name: 'Main Dishes',
    description: 'Traditional main dishes.',
  });
  const drinks = await ensureCategory({
    commerce,
    name: 'Drinks',
    description: 'Cold natural drinks.',
  });
  const desserts = await ensureCategory({
    commerce,
    name: 'Desserts',
    description: 'Homemade desserts.',
  });

  const mofongo = await ensureProduct({
    commerce,
    category: mainDishes,
    name: 'Chicken Mofongo',
    description: 'Mashed plantains with seasoned chicken.',
    price: 450,
  });
  const juice = await ensureProduct({
    commerce,
    category: drinks,
    name: 'Passion Fruit Juice',
    description: 'Natural passion fruit juice.',
    price: 125,
  });
  const flan = await ensureProduct({
    commerce,
    category: desserts,
    name: 'Caramel Flan',
    description: 'Traditional caramel custard.',
    price: 150,
  });

  const address = await Address.findOneAndUpdate(
    { client: client._id, label: 'Home' },
    {
      $set: {
        street: 'Calle 27 #10',
        sector: 'Mirador Norte',
        city: 'Santo Domingo',
        reference: 'Apartment 3B',
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    },
  );

  await Favorite.updateOne(
    { client: client._id, commerce: commerce._id },
    {
      $setOnInsert: {
        client: client._id,
        commerce: commerce._id,
      },
    },
    { upsert: true, runValidators: true },
  );

  const addressSnapshot = {
    label: address.label,
    street: address.street,
    sector: address.sector,
    city: address.city,
    reference: address.reference,
  };

  await Order.updateOne(
    { _id: new mongoose.Types.ObjectId('690000000000000000000001') },
    {
      $setOnInsert: {
        client: client._id,
        commerce: commerce._id,
        delivery: null,
        address: address._id,
        addressSnapshot,
        items: [
          {
            product: mofongo._id,
            name: mofongo.name,
            image: mofongo.image,
            unitPrice: 450,
            quantity: 1,
            lineTotal: 450,
          },
          {
            product: juice._id,
            name: juice.name,
            image: juice.image,
            unitPrice: 125,
            quantity: 2,
            lineTotal: 250,
          },
        ],
        status: ORDER_STATUSES.PENDING,
        subtotal: 700,
        itbisPercentage: 18,
        itbisAmount: 126,
        total: 826,
      },
    },
    { upsert: true, runValidators: true },
  );

  await Order.updateOne(
    { _id: new mongoose.Types.ObjectId('690000000000000000000002') },
    {
      $setOnInsert: {
        client: client._id,
        commerce: commerce._id,
        delivery: delivery._id,
        address: address._id,
        addressSnapshot,
        items: [
          {
            product: flan._id,
            name: flan.name,
            image: flan.image,
            unitPrice: 150,
            quantity: 2,
            lineTotal: 300,
          },
        ],
        status: ORDER_STATUSES.COMPLETED,
        subtotal: 300,
        itbisPercentage: 18,
        itbisAmount: 54,
        total: 354,
        assignedAt: new Date('2026-11-23T14:00:00.000Z'),
        completedAt: new Date('2026-11-23T14:45:00.000Z'),
      },
    },
    { upsert: true, runValidators: true },
  );

  return {
    client,
    delivery,
    commerceUser,
    commerce,
  };
};

module.exports = {
  seedDemoData,
};
