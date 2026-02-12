// routes/serviceEngineerRoutes.js
const express = require("express");
const router = express.Router();
const {

  loginEngineer,
  verifyOtp,
  resetPassword,
  updatePasswordOtp,
  changePassword,
  getEngineerDashboard,
  resendOtp,
  getEngineerById,
  updateEngineer,
  sendRegisterOtp,
  verifyRegisterOtp,
  registerEngineer
} = require("../../controllers/engineers/serviceEngineerController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");



//register servicess engineer
router.post("/register/send-otp", sendRegisterOtp);
router.post("/register/verify-otp", verifyRegisterOtp);
router.post("/register", registerEngineer);

router.post("/login", loginEngineer);
router.post("/forgot-pass/send-otp", updatePasswordOtp);
router.post("/forgot-pass/verify-otp", verifyOtp);
router.post("/reset-pass", resetPassword);
router.post("/change-pass", authenticate, authorize("engineer"), changePassword);
router.post("/resend-otp", resendOtp);

router.put("/update", authenticate, authorize("engineer"), updateEngineer);
router.get(
  "/dashboard",
  authenticate, authorize("engineer"),
  getEngineerDashboard
);
router.get(
  "/profile",
  authenticate, authorize("engineer"),
  getEngineerById
);




module.exports = router;
