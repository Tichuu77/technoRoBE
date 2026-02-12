// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const {
  register,
  login,
  profile,
  update,
  changePassword,
  getAllSubAdmins,
  toggleStatus,
  remove,
  forgotPasswordOtp,
  verifyAdminOtp,
  resetPassword,
  getDashboradStats,
  getAdminById,
  subadminUpdate,
  resendAdminOtp,
  getRevenueSummary,
  createSuperAdmin
} = require("../../controllers/admins/adminController");
const { authenticate,authorize } = require("../../middlewares/authMiddleware");
const { revenueSummaryValidation,  updateAdmin } = require("../../validations/adminValidation");
const {validateQuery} = require("../../middlewares/validateRequest");
const upload = require("../../utils/multer");

// routes/adminRoutes.js
router.post("/setup-super-admin", createSuperAdmin);


router.post("/register",authenticate,authorize("admin"), register);
router.post("/login", login);

router.get("/profile", authenticate, authorize("admin"), profile);
router.put("/update", authenticate, authorize("admin"), upload.single('picture'), update);
router.get("/details/:id",authenticate, authorize("admin"), getAdminById);
router.put("/change-password", authenticate,authorize("admin"), changePassword);
router.get("/all", authenticate,authorize("admin"), getAllSubAdmins);
router.put("/toggle-status/:id", authenticate,authorize("admin"), toggleStatus);
router.delete("/delete/:id", authenticate,authorize("admin"), remove);
router.get("/dashborad-stats",authenticate, getDashboradStats);

// Add route
router.get(
  "/revenue-summary",
  authenticate,
  authorize("admin"),
  validateQuery(revenueSummaryValidation, "query"),
  getRevenueSummary
);


router.put("/subadmin/update/:id", authenticate,authorize("admin") ,subadminUpdate )

router.post("/forgot-pass/send-otp", forgotPasswordOtp);
router.post("/forgot-pass/verify-otp", verifyAdminOtp);
router.post("/reset-pass", resetPassword);
router.post("/resend-otp", resendAdminOtp);


module.exports = router;
