const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const userService = require('../services/user.service');

const getMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  return new ApiResponse(200, 'Profile fetched', user).send(res);
});

const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await userService.getPublicProfile(BigInt(req.params.id));
  return new ApiResponse(200, 'Profile fetched', user).send(res);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  return new ApiResponse(200, 'Profile updated', user).send(res);
});

/**
 * Profile image upload. Vercel's serverless functions have an ephemeral,
 * read-only-except-/tmp filesystem, so we don't persist files to local
 * disk. Instead, the client uploads the file directly to object storage
 * (e.g. a Supabase Storage bucket) and sends us the resulting public URL,
 * which we simply persist against the user record.
 */
const uploadProfilePhoto = asyncHandler(async (req, res) => {
  const { profilePhotoUrl } = req.body;
  if (!profilePhotoUrl) {
    throw ApiError.badRequest('profilePhotoUrl is required (upload the file to storage first)');
  }
  const user = await userService.updateProfilePhoto(req.user.id, profilePhotoUrl);
  return new ApiResponse(200, 'Profile photo updated', user).send(res);
});

module.exports = { getMyProfile, getPublicProfile, updateProfile, uploadProfilePhoto };
