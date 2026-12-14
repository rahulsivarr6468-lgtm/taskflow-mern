/**
 * Centralized error handler — one consistent JSON shape for every failure:
 *   { success: false, message, errors? }
 *
 * Mapping:
 *  - Mongoose ValidationError        -> 400 with per-field messages
 *  - Mongo duplicate key (11000)     -> 409 (duplicate email)
 *  - JWT invalid/expired             -> 401
 *  - CastError (malformed id)        -> 400
 *  - err.statusCode set by handlers  -> that status
 *  - anything else                   -> 500 (message hidden outside dev)
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors;

  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = "Validation failed";
    errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.message;
    }
  } else if (err.errors && typeof err.errors === "object") {
    // Controller-built validation errors (badRequest with a field map).
    errors = err.errors;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : null;
    message = field
      ? `${field[0].toUpperCase()}${field.slice(1)} already exists`
      : "Duplicate value already exists";
    if (field === "email") message = "Email already registered";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Not authorized: token invalid or expired";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "value"}`;
  } else if (statusCode === 500 && process.env.NODE_ENV === "production") {
    message = "Internal Server Error";
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (process.env.NODE_ENV !== "production" && statusCode === 500) {
    body.error = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { errorHandler };
