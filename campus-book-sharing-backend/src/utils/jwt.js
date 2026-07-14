const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Sign a JWT access token for a given user payload.
 * @param {{id: string|bigint, isAdmin: boolean}} user
 */
function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id.toString(), isAdmin: !!user.isAdmin },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = { signAccessToken, verifyAccessToken };
