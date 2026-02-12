const express = require("express");
const router = express.Router();
const {getNotification,
  getUnreadCount,
  markAllAsRead,
  sendNotification,
  getNotifications,
  markAsRead,
  deleteNotification} = require("../controllers/notificationController");
const {
  validateRequest,
  validateQuery,
  validateParams,
} = require("../middlewares/validateRequest");
const notificationValidation = require("../validations/notificationValidator");
// const { authenticate } = require("../middleware/auth"); // Your auth middleware

// Get all notifications for logged-in user
router.get(
  "/",
  // authenticate,
  validateQuery(notificationValidation.getNotifications),
  getNotifications
);

// Get unread count
router.get(
  "/unread-count",
  // authenticate,
  getUnreadCount
);

// Mark all as read
router.patch(
  "/mark-all-read",
  // authenticate,
  markAllAsRead
);

// Send notification (Admin only)
router.post(
  "/send",
  // authenticate,
  // authorizeAdmin,
  validateRequest(notificationValidation.sendNotification),
  sendNotification
);

// Get single notification
router.get(
  "/:id",
  // authenticate,
  validateParams(notificationValidation.notificationId),
  getNotification
);

// Mark as read
router.patch(
  "/:id/read",
  // authenticate,
  validateParams(notificationValidation.notificationId),
  markAsRead
);

// Delete notification
router.delete(
  "/:id",
  // authenticate,
  validateParams(notificationValidation.notificationId),
  deleteNotification
);

module.exports = router;