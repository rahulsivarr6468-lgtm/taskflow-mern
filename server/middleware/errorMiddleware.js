/**
 * JobTrack error middleware.
 *
 * The existing `errorHandler` (middleware/errorHandler.js) already centralizes
 * every failure into one consistent shape — { success: false, message,
 * errors? } — for the auth/user APIs. JobTrack routes reuse it unchanged so
 * all APIs behave identically. This module simply re-exports it under the
 * planned `errorMiddleware` name, plus a tiny async wrapper for handlers.
 */

const { errorHandler } = require("./errorHandler");

/**
 * Wrap an async controller so rejections are forwarded to next(err)
 * instead of crashing the process (Express 5 handles this natively too,
 * but the wrapper keeps async handlers uniform and obvious).
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { errorHandler, asyncHandler };
