const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

/**
 * Validates req.body / req.query / req.params against a Zod schema map:
 *   validate({ body: bodySchema, query: querySchema, params: paramsSchema })
 * Replaces the corresponding req.* object with the parsed (and coerced) value.
 */
const validate = (schemas) => (req, res, next) => {
  try {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.query) req.query = schemas.query.parse(req.query);
    if (schemas.params) req.params = schemas.params.parse(req.params);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const details = err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    next(err);
  }
};

module.exports = validate;
