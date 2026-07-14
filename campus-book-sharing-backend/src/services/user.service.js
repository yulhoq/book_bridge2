const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { publicUserSelect } = require('./auth.service');

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

async function updateProfile(userId, data) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: publicUserSelect,
  });
  return user;
}

async function updateProfilePhoto(userId, profilePhotoUrl) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { profilePhotoUrl },
    select: publicUserSelect,
  });
  return user;
}

async function getPublicProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      profilePhotoUrl: true,
      department: true,
      reputationScore: true,
      totalReviews: true,
      createdAt: true,
    },
  });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

module.exports = { getProfile, updateProfile, updateProfilePhoto, getPublicProfile };
