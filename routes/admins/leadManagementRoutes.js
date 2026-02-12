// routes/leadManagementRoutes.js
const express = require("express");
const router = express.Router();
const { validateRequest } = require("../../middlewares/validateRequest");
const {
  createLeadSchema,
  updateLeadSchema,
  idParamSchema,
  assignLeadSchema,
} = require("../../validations/leadManagementValidation");
const {createLead,
  getAllLeads,
  getLeadById,
  deleteLead,
  assignLead,
  updateLeadStatus}= require("../../controllers/admins/leadManagementController");
const upload = require("../../utils/multer");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// Create Lead
router.post("/", validateRequest(createLeadSchema, "body"), createLead);

// Update Lead
// router.put("/:id", validateRequest(idParamSchema, "params"), validateRequest(updateLeadSchema, "body"), updateLead);

// Get All Leads
router.get("/",authenticate, authorize("admin"), getAllLeads);

// Get Single Lead
router.get("/:id",authenticate, authorize("admin"), validateRequest(idParamSchema, "params"), getLeadById);

// Delete Lead
router.delete("/:id",authenticate, authorize("admin"), validateRequest(idParamSchema, "params"), deleteLead);

router.put(
  "/assign/:id",
  authenticate, authorize("admin"),
  validateRequest(assignLeadSchema, "body"),
  assignLead
);
router.patch("/:id/status", updateLeadStatus);
// router.patch("/:id/remark", addLeadRemark);




// router.post(
//   "/:leadId/upload-feedback",
//   uploadFeedback
// );
// router.post(
//   "/:leadId/upload-signature",
//   upload.single("signature"),
//   uploadSignature
// );
module.exports = router;
