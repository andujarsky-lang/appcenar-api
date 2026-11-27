const mongoose = require('mongoose');
const { USER_ROLES } = require('../constants/domain');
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
const ApiError = require('../utils/ApiError');
const { removeStoredFiles } = require('../utils/files');

const deleteCommerceTypeCascade = async (commerceTypeId) => {
  const storedPaths = new Set();

  const deleted = await mongoose.connection.transaction(async (session) => {
    const commerceType = await CommerceType.findById(commerceTypeId)
      .session(session)
      .lean();

    if (!commerceType) {
      throw new ApiError(404, 'Commerce type was not found.');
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
        .select('items.image')
        .session(session)
        .lean();

      products.forEach((product) => storedPaths.add(product.image));
      orders.forEach((order) => {
        order.items.forEach((item) => storedPaths.add(item.image));
      });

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
  deleteCommerceTypeCascade,
};
