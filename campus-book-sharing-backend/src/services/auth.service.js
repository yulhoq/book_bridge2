const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { signAccessToken } = require('../utils/jwt');

const SALT_ROUNDS = 12;

const publicUserSelect = {
  id: true,
  universityEmail: true,
  studentId: true,
  fullName: true,
  profilePhotoUrl: true,
  phoneNumber: true,
  department: true,
  reputationScore: true,
  totalReviews: true,
  isAdmin: true,
  isActive: true,
  createdAt: true,
};

async function register(payload) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { universityEmail: payload.universityEmail },
        { studentId: payload.studentId },
      ],
    },
  });

  if (existing) {
    throw ApiError.conflict('An account with this email or student ID already exists');
  }

  const passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      universityEmail: payload.universityEmail,
      studentId: payload.studentId,
      fullName: payload.fullName,
      passwordHash,
      phoneNumber: payload.phoneNumber,
      department: payload.department,
    },
    select: publicUserSelect,
  });

  const token = signAccessToken(user);
  return { user, token };
}

async function login(universityEmail, password) {
  const user = await prisma.user.findUnique({ where: { universityEmail } });

  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  const token = signAccessToken(user);
  const { passwordHash, ...safeUser } = user;
  return { user: safeUser, token };
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) throw ApiError.unauthorized('Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return true;
}

module.exports = { register, login, changePassword, publicUserSelect };
