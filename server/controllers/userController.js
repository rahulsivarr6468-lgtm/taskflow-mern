// GET /api/users/profile — req.user is set by the protect middleware.
// The User model's toJSON transform strips the password hash.
exports.getProfile = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
};
