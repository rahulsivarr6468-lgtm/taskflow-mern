const express = require("express");
const {
  listApplications,
  createApplication,
  getApplication,
  updateApplication,
  deleteApplication,
  getStats,
} = require("../controllers/applicationController");
const { requireValidId } = require("../validators/applicationValidator");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

// NOTE: /stats must be registered before /:id or Express will treat
// "stats" as an id. requireValidId also guards every :id route (400).
router.get("/stats", getStats);
router.get("/", listApplications);
router.post("/", createApplication);
router.get("/:id", requireValidId, getApplication);
router.patch("/:id", requireValidId, updateApplication);
router.put("/:id", requireValidId, updateApplication);
router.delete("/:id", requireValidId, deleteApplication);

module.exports = router;
