const User = require("../models/User");
const { verifyToken } = require("../utils/token");

/**
 * Protect a route: requires `Authorization: Bearer <token>`.
 * 401 when the header is missing/malformed, the token is invalid or
 * expired, or the token's user no longer exists. On success, `req.user`
 * holds the authenticated user (password excluded by default).
 */
async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      const err = new Error("Not authorized: no token provided");
      err.statusCode = 401;
      return next(err);
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (tokenErr) {
      const err = new Error("Not authorized: token invalid or expired");
      err.statusCode = 401;
      return next(err);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      const err = new Error("Not authorized: user not found");
      err.statusCode = 401;
      return next(err);
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect };
