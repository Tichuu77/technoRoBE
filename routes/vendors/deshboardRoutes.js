const express = require("express");
const router = express.Router();

const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const { getVendorDashboard } = require("../../controllers/vendors/deshboardController");

// VENDOR DASHBOARD
router.get("/", authenticate, authorize("vendor"), getVendorDashboard);

module.exports = router;