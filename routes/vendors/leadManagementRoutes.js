// routes/leadManagementRoutes.js
const express = require("express");
const router = express.Router();
const { validateRequest } = require("../../middlewares/validateRequest");
const {
  idParamSchema,
  assignLeadSchema,
} = require("../../validations/leadManagementValidation");

const {createLead,
      getAllLeads,
      getLeadById,
     assignLead} = require("../../controllers/vendors/leadManagementController");

const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// Create Lead (VENDOR)
router.post(
  "/",
  authenticate,
  authorize("vendor"),
  createLead
);
// Get All Leads
router.get("/",authenticate, authorize("vendor"), getAllLeads);

// Get Single Lead
router.get("/:id",authenticate, authorize("vendor"), validateRequest(idParamSchema, "params"), getLeadById);


router.put(
  "/assign/:id",
  validateRequest(assignLeadSchema, "body"),
  assignLead
);

module.exports = router;
