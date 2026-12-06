const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getDeliveryProfile = asyncHandler(async (request, response) => {
    const user = await User.findById(request.user._id);

    if (!user) {
        throw new ApiError(404, 'Delivery profile was not found.');
    }

    response.json({
        data: {
            firstName: user.firstName,
            lastName: user.lastName,
            userName: user.userName,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage,
            isAvailable: user.isAvailable,
        },
    });
});

const updateDeliveryProfile = asyncHandler(async (request, response) => {
    const user = await User.findById(request.user._id);

    if (!user) {
        throw new ApiError(404, 'Delivery profile was not found.');
    }

    user.firstName = request.body.firstName.trim();
    user.lastName = request.body.lastName.trim();
    user.phone = request.body.phone.trim();

    if (request.file) {
        user.profileImage = `/uploads/users/${request.file.filename}`;
    }

    await user.save();

    response.json({
        message: 'Delivery profile updated successfully.',
        data: {
            firstName: user.firstName,
            lastName: user.lastName,
            userName: user.userName,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage,
            isAvailable: user.isAvailable,
        },
    });
});

module.exports = {
    getDeliveryProfile,
    updateDeliveryProfile,
};
