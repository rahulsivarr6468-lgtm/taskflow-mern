const User = require("../models/User");
const { signToken } = require("../utils/token");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function badRequest(message, errors) {
  const err = new Error(message);
  err.statusCode = 400;
  if (errors) err.errors = errors;
  return err;
}

function unauthorized(message) {
  const err = new Error(message);
  err.statusCode = 401;
  return err;
}

/** Public shape of a user: never includes the password hash. */
function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const errors = {};

    if (!name || !String(name).trim()) errors.name = "Name is required";
    if (!email || !String(email).trim()) errors.email = "Email is required";
    else if (!EMAIL_RE.test(String(email).trim()))
      errors.email = "Please provide a valid email address";
    if (!password) errors.password = "Password is required";
    else if (String(password).length < 6)
      errors.password = "Password must be at least 6 characters";

    if (Object.keys(errors).length > 0) {
      return next(badRequest("Validation failed", errors));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      const err = new Error("Email already registered");
      err.statusCode = 409;
      err.code = "DUPLICATE_EMAIL";
      return next(err);
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token: signToken(user._id),
      user: publicUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const errors = {};

    if (!email || !String(email).trim()) errors.email = "Email is required";
    if (!password) errors.password = "Password is required";
    if (Object.keys(errors).length > 0) {
      return next(badRequest("Validation failed", errors));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    // +password: the field is select:false by default.
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    // One generic message for unknown email and wrong password alike, so
    // the API never reveals which credential was incorrect.
    if (!user || !(await user.comparePassword(password))) {
      return next(unauthorized("Invalid email or password"));
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: signToken(user._id),
      user: publicUser(user),
    });
  } catch (err) {
    next(err);
  }
};
