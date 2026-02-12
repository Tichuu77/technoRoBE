const express = require("express");
const router = express.Router();
const {getNotifications,
  markAsRead} = require("../../controllers/engineers/notificationController");
const {
  validateRequest,
  validateQuery,
  validateParams,
} = require("../../middlewares/validateRequest");
const notificationValidation = require("../../validations/notificationValidator");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
// const { authenticate } = require("../middleware/auth"); // Your auth middleware

// Get all notifications for logged-in user
router.get(
  "/",
  // authenticate,
    authenticate, authorize("engineer"),
  validateQuery(notificationValidation.getNotifications),
  getNotifications
);

// Mark as read
router.patch(
  "/:id/read",
    authenticate, authorize("engineer"),
  // authenticate,
  validateParams(notificationValidation.notificationId),
  markAsRead
);



module.exports = router;