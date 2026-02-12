const express = require("express");
const router = express.Router();
const { validateRequest } = require("../../middlewares/validateRequest");
const {

    idParamSchema,
    assignLeadSchema,
} = require("../../validations/leadManagementValidation");
const {getAllLeads,
    getLeadById,
    updateLeadStatus,
    addLeadRemark,
    uploadFeedback,
uploadSignature,
acceptLead,
rejectLead} = require("../../controllers/engineers/leadsManagementController");
const upload = require("../../utils/multer")
const { authenticate, authorize } = require("../../middlewares/authMiddleware");


router.use(authenticate,authorize("engineer"));
// Get All Leads
router.get("/",getAllLeads);

// Get Single Lead
router.get("/:id", validateRequest(idParamSchema, "params"),getLeadById);

// Delete Lead
// router.delete("/:id", validateRequest(idParamSchema, "params"),deleteLead);

// router.put(
//   "/assign/:id",
//    
//   validateRequest(assignLeadSchema, "body"),
//  assignLead
// );
router.patch("/:id/status",updateLeadStatus);
router.patch("/:id/remark",addLeadRemark);




router.post(
    "/:leadId/upload-feedback",
   
uploadFeedback
);
router.post(
    "/:leadId/upload-signature",
   
    upload.single("signature"),
uploadSignature
);
// Engineer Accept Lead
router.put("/lead/accept",acceptLead);

// Engineer Reject Lead
router.put("/reject",rejectLead);

module.exports = router;
