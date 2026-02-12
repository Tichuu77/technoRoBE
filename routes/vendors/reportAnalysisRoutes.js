const express = require("express");
const router = express.Router();

const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const {getSummary,
  leadsVsCompleted,
  topEngineers,
  engineerReport,} = require("../../controllers/vendors/reportController");

router.get(
  "/summary",
  authenticate,
  authorize("vendor"),
  getSummary
);

router.get(
  "/leads-vs-completed",
  authenticate,
  authorize("vendor"),
  leadsVsCompleted
);

router.get(
  "/top-engineers",
  authenticate,
  authorize("vendor"),
  topEngineers
);

router.get(
  "/engineer-report",
  authenticate,
  authorize("vendor"),
  engineerReport
);

module.exports = router;
