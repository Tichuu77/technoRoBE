const express = require("express");
const router = express.Router();
const { registerVendor,
  loginVendor,
  forgotPasswordOtp,
  verifyOtp,
  resendOtp,
  resetPassword,
  updateVendor,
  getVendorById,
  changeVendorPassword } = require("../../controllers/vendors/vendorController");
const { validateRequest } = require("../../middlewares/validateRequest");
const {

  loginSchema,
} = require("../../validations/vendorValidation");
const { authenticate } = require("../../middlewares/authMiddleware");
const upload = require("../../utils/multer");



// ✅ Login Vendor
router.post(
  "/register",
  upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]),
  registerVendor
);

router.post("/login", validateRequest(loginSchema, "body"), loginVendor);
router.post("/forgot-pass/send-otp", forgotPasswordOtp);
router.post("/forgot-pass/verify-otp", verifyOtp);
router.post("/reset-pass", resetPassword);
router.post("/resend-otp", resendOtp);


router.put("/update-profile", upload.fields([
  { name: "gstFile", maxCount: 1 },
  { name: "panFile", maxCount: 1 },
  { name: "aadharFile", maxCount: 1 },
]),authenticate, updateVendor)
router.get("/getById", authenticate, getVendorById)
router.put("/change-password", authenticate, changeVendorPassword)

module.exports = router;
