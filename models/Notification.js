const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    // Universal recipient field - can be any user type
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Recipient is required"],
      refPath: "recipientModel",
      index: true,
    },
    recipientModel: {
      type: String,
      required: [true, "Recipient model is required"],
      enum: [
        "ServiceEngineer",
        "Vendor",
        "Admin",
        "Manufacturer",
        "Customer",
     
      ],
      index: true,
    },

    // Notification details
    type: {
      type: String,
      required: [true, "Notification type is required"],
      enum: [
        // Lead related
        "new_lead",
        "lead_assigned",
        "lead_updated",
        "lead_completed",
        "lead_cancelled",

        // Inventory related
        "inventory_request",
        "inventory_approved",
        "inventory_rejected",
        "inventory_issued",
        "low_stock_alert",

        // Order related
        "new_order",
        "order_confirmed",
        "order_shipped",
        "order_delivered",
        "order_cancelled",

        // Service related
        "service_scheduled",
        "service_reminder",
        "service_completed",
        "service_feedback",

        // Payment related
        "payment_received",
        "payment_pending",
        "payment_failed",

        // Customer related
        "customer_registered",
        "customer_verified",

        // System related
        "system_alert",
        "account_updated",
        "password_changed",

        // General
        "message",
        "reminder",
        "announcement",
      ],
      index: true,
    },

    title: {
      type: String,
      required: [true, "Notification title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },

    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },

    // Reference to related entity (optional)
    relatedEntity: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "relatedEntityModel",
    },
    relatedEntityModel: {
      type: String,
      enum: [
        "LeadManagement",
        "InventoryRequest",
        "Order",
        "Service",
        "Product",
        "Customer",
        "Payment",
        null,
      ],
    },

    // Additional data (flexible JSON field)
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Notification status
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },

    // Priority level
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },

    // Action URL (optional - for frontend navigation)
    actionUrl: {
      type: String,
      trim: true,
    },

    // Delivery channels
    channels: {
      inApp: {
        type: Boolean,
        default: true,
      },
      email: {
        type: Boolean,
        default: false,
      },
      sms: {
        type: Boolean,
        default: false,
      },
      push: {
        type: Boolean,
        default: false,
      },
    },

    // Delivery status
    deliveryStatus: {
      inApp: {
        type: String,
        enum: ["pending", "delivered", "failed"],
        default: "delivered",
      },
      email: {
        type: String,
        enum: ["pending", "sent", "delivered", "failed", "not_sent"],
        default: "not_sent",
      },
      sms: {
        type: String,
        enum: ["pending", "sent", "delivered", "failed", "not_sent"],
        default: "not_sent",
      },
      push: {
        type: String,
        enum: ["pending", "sent", "delivered", "failed", "not_sent"],
        default: "not_sent",
      },
    },

    // Auto-expire (optional)
    expiresAt: {
      type: Date,
      index: true,
    },

    // Sender info (optional)
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "senderModel",
    },
    senderModel: {
      type: String,
      enum: ["ServiceEngineer", "Vendor", "Admin", "Manufacturer", "System", null],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better performance
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipientModel: 1, type: 1 });
NotificationSchema.index({ priority: 1, createdAt: -1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for age of notification
NotificationSchema.virtual("age").get(function () {
  const now = new Date();
  const diff = Math.floor((now - this.createdAt) / 1000); // in seconds
  
  if (diff < 60) return `${diff} seconds ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  return `${Math.floor(diff / 86400)} days ago`;
});

// Method to mark as read
NotificationSchema.methods.markAsRead = async function () {
  this.isRead = true;
  this.readAt = new Date();
  return await this.save();
};

// Method to mark as unread
NotificationSchema.methods.markAsUnread = async function () {
  this.isRead = false;
  this.readAt = null;
  return await this.save();
};

// Static method to create notification for multiple recipients
NotificationSchema.statics.createBulk = async function (recipients, notificationData) {
  const notifications = recipients.map((recipient) => ({
    ...notificationData,
    recipient: recipient.id,
    recipientModel: recipient.model,
  }));
  return await this.insertMany(notifications);
};

// Static method to find unread notifications
NotificationSchema.statics.findUnread = function (recipient, recipientModel) {
  return this.find({
    recipient,
    recipientModel,
    isRead: false,
  }).sort({ createdAt: -1 });
};

// Static method to count unread notifications
NotificationSchema.statics.countUnread = function (recipient, recipientModel) {
  return this.countDocuments({
    recipient,
    recipientModel,
    isRead: false,
  });
};

// Static method to mark all as read
NotificationSchema.statics.markAllAsRead = async function (recipient, recipientModel) {
  return await this.updateMany(
    { recipient, recipientModel, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

// Static method to delete old notifications
NotificationSchema.statics.deleteOld = async function (days = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  return await this.deleteMany({
    createdAt: { $lt: cutoffDate },
    isRead: true,
  });
};

module.exports = mongoose.model("Notification", NotificationSchema);