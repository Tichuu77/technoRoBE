
const express = require("express");
const router = express.Router();
const {
  addVendorByAdmin,
  getAllVendors,
  getVendorById,
  updateVendor,
  deleteVendor,
  toggleStatus,
  toggleVerification,
} = require("../../controllers/admins/adminVendorController");
const {validateRequest} = require("../../middlewares/validateRequest");
const {
  createVendorSchema,
  updateVendorSchema,
  querySchema,

} = require("../../validations/vendorValidation");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const upload = require("../../utils/multer");

// ✅ add Vendor By Admin
router.post("/add", authenticate, authorize("admin"),  upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]), addVendorByAdmin);


// ✅ Get All Vendors
router.get("/", authenticate, authorize("admin"), validateRequest(querySchema, "query"), getAllVendors);

// ✅ Get Vendor by ID
router.get("/:id", authenticate, authorize("admin"), getVendorById);

// ✅ Update Vendor
router.put("/:id", authenticate,  upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]), authorize("admin"), updateVendor);

// ✅ Delete Vendor
router.delete("/:id",authenticate, authorize("admin"), deleteVendor);
router.patch("/toggle-status/:id",authenticate, authorize("admin"), toggleStatus);
router.patch("/toggle-verification/:id/:status", toggleVerification);

module.exports = router;