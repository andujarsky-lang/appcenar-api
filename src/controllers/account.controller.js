const { User, Commerce } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getAccountProfile = asyncHandler(async (request, response) => {
    const [user, commerce] = await Promise.all([
        User.findById(request.user._id),
        Commerce.findOne({ user: request.user._id }),
    ]);

    if (!user || !commerce) {
        throw new ApiError(404, 'Commerce profile was not found.');
    }

    response.json({
        data: {
            email: user.email,
            phone: user.phone,
            commerce: {
                name: commerce.name,
                description: commerce.description,
                openingTime: commerce.openingTime,
                closingTime: commerce.closingTime,
                logo: commerce.logo,
            },
        },
    });
});

const updateAccountProfile = asyncHandler(async (request, response) => {
    const [user, commerce] = await Promise.all([
        User.findById(request.user._id),
        Commerce.findOne({ user: request.user._id }),
    ]);

    if (!user || !commerce) {
        throw new ApiError(404, 'Commerce profile was not found.');
    }

    const email = request.body.email.trim().toLowerCase();

    const existingEmail = await User.findOne({
        email,
        _id: { $ne: user._id },
    });

    if (existingEmail) {
        throw new ApiError(409, 'This email is already in use.');
    }

    user.email = email;
    user.phone = request.body.phone.trim();

    commerce.phone = request.body.phone.trim();
    commerce.openingTime = request.body.openingTime;
    commerce.closingTime = request.body.closingTime;

    if (request.file) {
        commerce.logo = `/uploads/commerces/${request.file.filename}`;
    }

    await Promise.all([
        user.save(),
        commerce.save(),
    ]);

    response.json({
        message: 'Commerce profile updated successfully.',
        data: {
            email: user.email,
            phone: user.phone,
            commerce: {
                name: commerce.name,
                description: commerce.description,
                openingTime: commerce.openingTime,
                closingTime: commerce.closingTime,
                logo: commerce.logo,
            },
        },
    });
});

module.exports = {
    getAccountProfile,
    updateAccountProfile,
};