const jwt = require("jsonwebtoken");
const { config } = require("../config/env");

/** Issue a JWT for an authenticated user id. */
function signToken(userId) {
  if (!config.jwtSecret) {
    const err = new Error("JWT_SECRET is not configured");
    err.code = "MISSING_ENV";
    throw err;
  }
  return jwt.sign({ id: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpire,
  });
}

/** Verify a JWT. Throws on invalid/expired tokens (mapped to 401upstream). */
function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = { signToken, verifyToken };
