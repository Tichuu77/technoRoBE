const express = require("express");
const router = express.Router();
const { login, forgotPasswordOtp, verifyOtp, resetPassword, resendOtp, update, getById, changePassword, register } = require("../../controllers/manufactures/manufacturerAuthController");
const { validateRequest } = require("../../middlewares/validateRequest");
const {

  loginSchema,
} = require("../../validations/vendorValidation");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const upload = require("../../utils/multer");



// ✅ Login Vendor
router.post("/login", validateRequest(loginSchema, "body"), login);


// ✅ Login Vendor
router.post(
  "/register",
  upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]),
  register
);


router.post("/forgot-pass/send-otp", forgotPasswordOtp);
router.post("/forgot-pass/verify-otp", verifyOtp);
router.post("/reset-pass", resetPassword);
router.post("/resend-otp", resendOtp);


router.put("/update-profile", authenticate, authorize("manufacturer"), upload.fields([
  { name: "gstFile", maxCount: 1 },
  { name: "panFile", maxCount: 1 },
  { name: "aadharFile", maxCount: 1 },
]), update)
router.get("/getById", authenticate, authorize("manufacturer"), getById)
router.put("/change-password", authenticate, authorize("manufacturer"), changePassword)

module.exports = router;
