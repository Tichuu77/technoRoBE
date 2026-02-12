const Notification = require("../models/Notification");
const NotificationService = require("../utils/notificationService");

// Get All Notifications for User
exports.getNotifications = async (req, res) => {
  try {
    const { userId, userModel } = req.body; // Assuming auth middleware
    const { isRead, type, priority, startDate, endDate, page, limit, sortBy, sortOrder } =
      req.query;

    const query = {
      recipient: userId,
      recipientModel: userModel,
    };

    if (isRead !== undefined) query.isRead = isRead;
    if (type) query.type = type;
    if (priority) query.priority = priority;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .populate("sender", "name email")
        .populate("relatedEntity")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(query),
      Notification.countUnread(userId, userModel),
    ]);

    res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching notifications",
      error: error.message,
    });
  }
};

// Get Unread Count
exports.getUnreadCount = async (req, res) => {
  try {
    const { userId, userModel } = req.user;
    const count = await Notification.countUnread(userId, userModel);

    res.status(200).json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching unread count",
      error: error.message,
    });
  }
};

// Get Single Notification
exports.getNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate("sender", "name email")
      .populate("relatedEntity");

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    // Check if user has access to this notification
    if (notification.recipient.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching notification",
      error: error.message,
    });
  }
};

// Mark as Read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    if (notification.recipient.toString() !== req.body.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    await notification.markAsRead();

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error marking notification as read",
      error: error.message,
    });
  }
};

// Mark All as Read
exports.markAllAsRead = async (req, res) => {
  try {
    const { userId, userModel } = req.user;
    const result = await Notification.markAllAsRead(userId, userModel);

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: { modifiedCount: result.modifiedCount },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error marking all as read",
      error: error.message,
    });
  }
};

// Delete Notification
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    if (notification.recipient.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    await Notification.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting notification",
      error: error.message,
    });
  }
};

// Send Manual Notification (Admin only)
exports.sendNotification = async (req, res) => {
  try {
    const notification = await NotificationService.sendToOne({
      ...req.body,
      sender: req.user.userId,
      senderModel: req.user.userModel,
    });

    res.status(201).json({
      success: true,
      message: "Notification sent successfully",
      data: notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error sending notification",
      error: error.message,
    });
  }
};