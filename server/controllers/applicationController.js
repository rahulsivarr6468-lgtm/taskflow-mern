const Application = require("../models/Application");
const { STATUSES } = require("../models/Application");
const {
  validateApplication,
  sanitizeApplication,
} = require("../validators/applicationValidator");
const { asyncHandler } = require("../middleware/errorMiddleware");

function badRequest(message, errors) {
  const err = new Error(message);
  err.statusCode = 400;
  if (errors) err.errors = errors;
  return err;
}

function notFound() {
  const err = new Error("Application not found");
  err.statusCode = 404;
  return err;
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * GET /api/applications
 * Query: search (company/role), status, jobType, sort (date|-date|company),
 *        upcoming=true (interviewDate >= today & status in pipeline)
 */
exports.listApplications = asyncHandler(async (req, res) => {
  const { search, status, jobType, sort = "-applicationDate", upcoming } = req.query;
  const filter = { user: req.user._id };

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [{ companyName: rx }, { role: rx }];
  }
  if (status) {
    if (!STATUSES.includes(status)) {
      throw badRequest(`Status must be one of: ${STATUSES.join(", ")}`);
    }
    filter.status = status;
  }
  if (jobType) filter.jobType = jobType;
  if (upcoming === "true") {
    filter.interviewDate = { $gte: new Date() };
    filter.status = { $nin: ["Selected", "Rejected"] };
  }

  const sortMap = {
    "-applicationDate": { applicationDate: -1 },
    applicationDate: { applicationDate: 1 },
    company: { companyName: 1 },
    "-company": { companyName: -1 },
    interviewDate: { interviewDate: 1 },
  };

  let query = Application.find(filter).sort(
    sortMap[sort] || sortMap["-applicationDate"]
  );
  // Company sorting must be case-insensitive ("alpha Works" before
  // "Beta Labs"); MongoDB's default binary collation puts every uppercase
  // letter before every lowercase one.
  if (sort === "company" || sort === "-company") {
    query = query.collation({ locale: "en", strength: 2 });
  }
  const applications = await query.lean();

  res.status(200).json({
    success: true,
    count: applications.length,
    applications,
  });
});

/** POST /api/applications */
exports.createApplication = asyncHandler(async (req, res) => {
  const errors = validateApplication(req.body || {});
  if (Object.keys(errors).length > 0) throw badRequest("Validation failed", errors);
  const application = await Application.create({
    ...sanitizeApplication(req.body || {}),
    user: req.user._id,
  });
  res.status(201).json({
    success: true,
    message: "Application created",
    application,
  });
});

/** GET /api/applications/:id */
exports.getApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!application) throw notFound();
  res.status(200).json({ success: true, application });
});

/** PATCH /api/applications/:id */
exports.updateApplication = asyncHandler(async (req, res) => {
  const errors = validateApplication(req.body || {}, { partial: true });
  if (Object.keys(errors).length > 0) throw badRequest("Validation failed", errors);
  const updates = sanitizeApplication(req.body || {});
  if (Object.keys(updates).length === 0) {
    throw badRequest("No updatable fields provided");
  }
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    {
      new: true,
      runValidators: true,
    }
  );
  if (!application) throw notFound();
  res.status(200).json({
    success: true,
    message: "Application updated",
    application,
  });
});

/** DELETE /api/applications/:id */
exports.deleteApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!application) throw notFound();
  res.status(200).json({ success: true, message: "Application deleted" });
});

/** GET /api/applications/stats (dashboard) — register BEFORE /:id route. */
exports.getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [total, byStatus] = await Promise.all([
    Application.countDocuments({ user: userId }),
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]).then((rows) => {
      const out = {};
      for (const s of STATUSES) out[s] = 0;
      for (const r of rows) out[r._id] = r.count;
      return out;
    }),
  ]);

  const now = new Date();
  const [upcomingInterviews, recent] = await Promise.all([
    Application.find({
      user: userId,
      interviewDate: { $gte: now },
      status: { $nin: ["Selected", "Rejected"] },
    })
      .sort({ interviewDate: 1 })
      .limit(10)
      .lean(),
    Application.find({ user: userId })
      .sort({ applicationDate: -1 })
      .limit(5)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      total,
      byStatus,
      upcomingInterviews,
      upcomingInterviewsCount: upcomingInterviews.length,
      recent,
    },
  });
});
