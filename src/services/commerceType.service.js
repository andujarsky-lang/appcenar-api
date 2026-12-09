const { ORDER_STATUSES, USER_ROLES } = require('../constants/domain');
const {
  Category,
  Commerce,
  CommerceType,
  Favorite,
  Order,
  Product,
  Role,
  User,
} = require('../models');
const { runInTransaction } = require('../database/transaction');
const ApiError = require('../utils/ApiError');
const { removeStoredFiles, storedPathFor } = require('../utils/files');
const { findPage, searchRegex } = require('../utils/pagination');

const notFound = () => new ApiError(404, 'Commerce type was not found.');

/** Admins see every type (optionally filtered); clients only active ones. */
const listCommerceTypes = (query, { onlyActive }) => {
  const filter = {};
  const search = searchRegex(query.search);

  if (onlyActive) {
    filter.isActive = true;
  } else if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }

  if (search) {
    filter.$or = [{ name: search }, { description: search }];
  }

  return findPage(CommerceType, {
    filter,
    query,
    sortableFields: ['name', 'isActive', 'createdAt', 'updatedAt'],
    defaultSort: { field: 'name', direction: 'asc' },
  });
};

const getCommerceType = async (id, { onlyActive }) => {
  const commerceType = await CommerceType.findOne({
    _id: id,
    ...(onlyActive ? { isActive: true } : {}),
  }).lean();

  if (!commerceType) {
    throw notFound();
  }

  return commerceType;
};

const createCommerceType = (data, iconFile) =>
  CommerceType.create({
    name: data.name,
    description: data.description,
    icon: storedPathFor('commerce-types', iconFile),
  });

/** The icon is optional when editing; the old file is removed if replaced. */
const updateCommerceType = async (id, data, iconFile) => {
  const commerceType = await CommerceType.findById(id);

  if (!commerceType) {
    throw notFound();
  }

  const previousIcon = commerceType.icon;
  commerceType.name = data.name;

  if (data.description !== undefined) {
    commerceType.description = data.description;
  }

  if (iconFile) {
    commerceType.icon = storedPathFor('commerce-types', iconFile);
  }

  await commerceType.save();

  if (iconFile) {
    await removeStoredFiles([previousIcon]);
  }

  return commerceType;
};

/**
 * Hard delete in cascade: the type, its commerces, their users, categories,
 * products, orders and favorites.
 */
const deleteCommerceTypeCascade = async (commerceTypeId) => {
  const storedPaths = new Set();

  const deleted = await runInTransaction(async (session) => {
    const commerceType = await CommerceType.findById(commerceTypeId)
      .session(session)
      .lean();

    if (!commerceType) {
      throw notFound();
    }

    storedPaths.add(commerceType.icon);

    const commerces = await Commerce.find({
      commerceType: commerceType._id,
    })
      .select('_id user logo')
      .session(session)
      .lean();
    const commerceIds = commerces.map((commerce) => commerce._id);
    const commerceUserIds = commerces.map((commerce) => commerce.user);

    commerces.forEach((commerce) => storedPaths.add(commerce.logo));

    if (commerceIds.length > 0) {
      const commerceRole = await Role.findOne({
        name: USER_ROLES.COMMERCE,
      })
        .select('_id')
        .session(session)
        .lean();

      if (!commerceRole) {
        throw new ApiError(
          500,
          'The Commerce role is not initialized in the database.',
        );
      }

      const products = await Product.find({
        commerce: { $in: commerceIds },
      })
        .select('image')
        .session(session)
        .lean();
      const orders = await Order.find({ commerce: { $in: commerceIds } })
        .select('items.image status delivery')
        .session(session)
        .lean();

      products.forEach((product) => storedPaths.add(product.image));
      orders.forEach((order) => {
        order.items.forEach((item) => storedPaths.add(item.image));
      });

      // Deliveries holding an InProgress order of these commerces must be
      // released, otherwise they would stay occupied forever.
      const busyDeliveryIds = orders
        .filter(
          (order) =>
            order.status === ORDER_STATUSES.IN_PROGRESS && order.delivery,
        )
        .map((order) => order.delivery);

      if (busyDeliveryIds.length > 0) {
        await User.updateMany(
          { _id: { $in: busyDeliveryIds } },
          { $set: { isAvailable: true } },
        ).session(session);
      }

      await Favorite.deleteMany({ commerce: { $in: commerceIds } }).session(
        session,
      );
      await Order.deleteMany({ commerce: { $in: commerceIds } }).session(
        session,
      );
      await Product.deleteMany({ commerce: { $in: commerceIds } }).session(
        session,
      );
      await Category.deleteMany({ commerce: { $in: commerceIds } }).session(
        session,
      );
      await Commerce.deleteMany({ _id: { $in: commerceIds } }).session(
        session,
      );
      await User.deleteMany({
        _id: { $in: commerceUserIds },
        role: commerceRole._id,
        isDefaultAdmin: { $ne: true },
      }).session(session);
    }

    await CommerceType.deleteOne({ _id: commerceType._id }).session(session);

    return {
      commerceTypeId: commerceType._id.toString(),
      deletedCommerces: commerceIds.length,
    };
  });

  await removeStoredFiles([...storedPaths]);

  return deleted;
};

module.exports = {
  createCommerceType,
  deleteCommerceTypeCascade,
  getCommerceType,
  listCommerceTypes,
  updateCommerceType,
};
