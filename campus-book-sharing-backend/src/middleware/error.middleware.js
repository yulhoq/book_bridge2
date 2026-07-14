const { Prisma } = require('@prisma/client');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Translates known Prisma errors into ApiError instances with
 * sensible HTTP status codes and messages.
 */
function normalizePrismaError(err) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const fields = (err.meta && err.meta.target) || [];
        return ApiError.conflict(
          `A record with this ${Array.isArray(fields) ? fields.join(', ') : fields} already exists`
        );
      }
      case 'P2003':
        return ApiError.badRequest('Invalid reference to a related record');
      case 'P2025':
        return ApiError.notFound('Requested record was not found');
      default:
        return ApiError.badRequest('Database request could not be processed');
    }
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return ApiError.badRequest('Invalid data provided to the database layer');
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    const prismaError = normalizePrismaError(err);
    if (prismaError) {
      error = prismaError;
    } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      error = ApiError.unauthorized('Invalid or expired token');
    } else {
      error = ApiError.internal(env.isProduction ? 'Something went wrong' : err.message);
    }
  }

  if (!env.isProduction && error.statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    statusCode: error.statusCode || 500,
    message: error.message,
    ...(error.details ? { details: error.details } : {}),
    ...(!env.isProduction && error.stack ? { stack: error.stack } : {}),
  });
}

module.exports = errorHandler;
