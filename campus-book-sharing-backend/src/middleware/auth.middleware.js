const { verifyAccessToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');

/**
 * Requires a valid JWT. Populates req.user with { id, isAdmin, ... }.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Authentication token missing or malformed');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await prisma.user.findUnique({
    where: { id: BigInt(payload.sub) },
    select: {
      id: true,
      universityEmail: true,
      fullName: true,
      isAdmin: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Account is inactive or no longer exists');
  }

  req.user = user;
  next();
});

/**
 * Restricts access to admin users. Must run after `authenticate`.
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return next(ApiError.forbidden('Admin privileges required'));
  }
  next();
};

/**
 * Optional authentication: attaches req.user if a valid token is present,
 * but does not fail the request if it's missing. Useful for endpoints
 * whose behavior varies slightly for logged-in users (e.g. book listing).
 */
const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: BigInt(payload.sub) },
      select: { id: true, isAdmin: true, isActive: true },
    });
    if (user && user.isActive) req.user = user;
  } catch (err) {
    // Ignore invalid tokens for optional auth
  }
  next();
});

module.exports = { authenticate, requireAdmin, optionalAuthenticate };
