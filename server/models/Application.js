const mongoose = require("mongoose");

const STATUSES = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"];
const JOB_TYPES = ["Internship", "Full-time"];

/**
 * A single job application tracked in JobTrack, scoped to an owning User.
 */
const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: [150, "Company name must be at most 150 characters"],
    },
    role: {
      type: String,
      required: [true, "Job role is required"],
      trim: true,
      maxlength: [150, "Job role must be at most 150 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, "Job description must be at most 5000 characters"],
      default: "",
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, "Location must be at most 150 characters"],
      default: "",
    },
    jobType: {
      type: String,
      enum: {
        values: JOB_TYPES,
        message: `Job type must be one of: ${JOB_TYPES.join(", ")}`,
      },
      default: "Full-time",
    },
    applicationDate: {
      type: Date,
      required: [true, "Application date is required"],
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(", ")}`,
      },
      default: "Applied",
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    url: {
      type: String,
      trim: true,
      maxlength: [2000, "Application URL must be at most 2000 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Search/filter/sort + dashboard queries run against these fields.
applicationSchema.index({ user: 1, applicationDate: -1 });
applicationSchema.index({ companyName: 1, role: 1 });
applicationSchema.index({ status: 1 });
applicationSchema.index({ applicationDate: -1 });
applicationSchema.index({ interviewDate: 1 });

module.exports =
  mongoose.models.Application ||
  mongoose.model("Application", applicationSchema);

module.exports.STATUSES = STATUSES;
module.exports.JOB_TYPES = JOB_TYPES;
