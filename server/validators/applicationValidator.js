const mongoose = require("mongoose");
const { STATUSES, JOB_TYPES } = require("../models/Application");

function isValidUrl(raw) {
  const trimmed = String(raw).trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) return false;
  const withProto = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return /^[\w.-]+\.[a-zA-Z]{2,}$/.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validate a create (full=true) or update (partial=true) application payload.
 * Mirrors the schema-level rules and returns { errors } with per-field
 * messages shaped the same way controller validation errors are:
 *   { field: "message", ... }
 * Express middleware style: call next(err) with err.statusCode=400 on failure.
 * Plain function `validateApplication(body, { partial })` returns errors map
 * so controllers/tests can reuse it without HTTP plumbing.
 */
function validateApplication(body = {}, { partial = false } = {}) {
  const errors = {};
  const src = body && typeof body === "object" ? body : {};

  const checkRequiredString = (field, label) => {
    const v = src[field];
    if (v === undefined || v === null || !String(v).trim()) {
      if (!partial) errors[field] = `${label} is required`;
      return;
    }
    if (typeof v !== "string") errors[field] = `${label} must be text`;
  };

  checkRequiredString("companyName", "Company name");
  checkRequiredString("role", "Job role");

  if (src.companyName !== undefined && String(src.companyName).length > 150)
    errors.companyName = "Company name must be at most 150 characters";
  if (src.role !== undefined && String(src.role).length > 150)
    errors.role = "Job role must be at most 150 characters";

  if (src.description !== undefined && String(src.description).length > 5000)
    errors.description = "Job description must be at most 5000 characters";
  if (src.location !== undefined && String(src.location).length > 150)
    errors.location = "Location must be at most 150 characters";

  if (src.jobType !== undefined && !JOB_TYPES.includes(src.jobType))
    errors.jobType = `Job type must be one of: ${JOB_TYPES.join(", ")}`;

  if (src.status !== undefined && !STATUSES.includes(src.status))
    errors.status = `Status must be one of: ${STATUSES.join(", ")}`;

  if (src.applicationDate !== undefined) {
    const d = new Date(src.applicationDate);
    if (Number.isNaN(d.getTime()))
      errors.applicationDate = "Application date must be a valid date";
  }
  if (src.interviewDate !== undefined && src.interviewDate !== null && src.interviewDate !== "") {
    const d = new Date(src.interviewDate);
    if (Number.isNaN(d.getTime()))
      errors.interviewDate = "Interview date must be a valid date";
  }

  if (src.url) {
    if (String(src.url).length > 2000)
      errors.url = "Application URL must be at most 2000 characters";
    else if (!isValidUrl(src.url))
      errors.url = "Please provide a valid URL";
  }

  return errors;
}

function applicationValidator(partial = false) {
  return (req, res, next) => {
    const errors = validateApplication(req.body || {}, { partial });
    if (Object.keys(errors).length > 0) {
      const err = new Error("Validation failed");
      err.statusCode = 400;
      err.errors = errors;
      return next(err);
    }
    next();
  };
}

/** Validate an :id route param is a well-formed ObjectId. */
function requireValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    const err = new Error("Invalid application id");
    err.statusCode = 400;
    return next(err);
  }
  next();
}

/** Sanitize + normalize an application payload for persistence. */
function sanitizeApplication(body = {}) {
  const out = {};
  const str = (v) => (typeof v === "string" ? v.trim() : v);
  if (body.companyName !== undefined) out.companyName = String(body.companyName).trim();
  if (body.role !== undefined) out.role = String(body.role).trim();
  if (body.description !== undefined) out.description = str(body.description) ?? "";
  if (body.location !== undefined) out.location = str(body.location) ?? "";
  if (body.jobType !== undefined) out.jobType = body.jobType;
  if (body.status !== undefined) out.status = body.status;
  if (body.applicationDate !== undefined) out.applicationDate = new Date(body.applicationDate);
  if (body.interviewDate !== undefined)
    out.interviewDate =
      body.interviewDate ? new Date(body.interviewDate) : null;
  if (body.url !== undefined) out.url = str(body.url) ?? "";
  return out;
}

module.exports = {
  validateApplication,
  applicationValidator,
  requireValidId,
  sanitizeApplication,
};
