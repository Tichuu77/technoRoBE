const express = require("express");
const router = express.Router();
const {engineerRespondToLead,
  vendorRespondToLead,
  adminOverrideLead,
  getPendingResponseLeads,
  getLeadAcceptanceHistory} = require("../controllers/leadAcceptanceController");
const { validateRequest, validateParams } = require("../middlewares/validateRequest");
const {leadValidation} = require("../validations/leadManagementValidation");
const { authenticate, authorize } = require("../middlewares/authMiddleware");

// Engineer respond to lead
router.patch(
  "/:id/engineer/respond",
  authenticate, authorize("engineer"),
  validateParams(leadValidation.leadId),
  validateRequest(leadValidation.respondToLead),
  engineerRespondToLead
);

// Vendor respond to lead
router.patch(
  "/:id/vendor/respond",
  validateParams(leadValidation.leadId),
  validateRequest(leadValidation.respondToLead),
  vendorRespondToLead
);

// Admin override
router.patch(
  "/:id/admin/override",
  validateParams(leadValidation.leadId),
  validateRequest(leadValidation.adminOverride),
  adminOverrideLead
);

// Get pending response leads for engineer
router.get(
  "/engineer/:engineerId/pending-response",
  getPendingResponseLeads
);

// Get lead acceptance history
router.get(
  "/:id/acceptance-history",
  validateParams(leadValidation.leadId),
  getLeadAcceptanceHistory
);

module.exports = router;