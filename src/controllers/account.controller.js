const { toProfileResponse } = require('../mappers/account.mapper');
const accountService = require('../services/account.service');
const asyncHandler = require('../utils/asyncHandler');

const getProfile = asyncHandler(async (request, response) => {
  const profile = await accountService.getProfile(request.user);
  response.json({ data: toProfileResponse(profile) });
});

const updateProfile = asyncHandler(async (request, response) => {
  const profile = await accountService.updateProfile(
    request.user,
    request.body,
    request.file,
  );
  response.json({ data: toProfileResponse(profile) });
});

module.exports = {
  getProfile,
  updateProfile,
};
