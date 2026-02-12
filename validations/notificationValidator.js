const Joi = require("joi");
const mongoose = require("mongoose");

const objectId = (value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
        return helpers.message("Invalid ObjectId");
    }
    return value;
};

const notificationValidation = {
    // Send Notification
    sendNotification: Joi.object({
        recipient: Joi.string().custom(objectId).required(),
        recipientModel: Joi.string()
            .valid("ServiceEngineer", "Vendor", "Admin", "Manufacturer", "Customer", "User")
            .required(),
        type: Joi.string()
            .valid(
                "new_lead",
                "lead_assigned",
                "lead_updated",
                "lead_completed",
                "lead_cancelled",
                "inventory_request",
                "inventory_approved",
                "inventory_rejected",
                "inventory_issued",
                "low_stock_alert",
                "new_order",
                "order_confirmed",
                "order_shipped",
                "order_delivered",
                "order_cancelled",
                "service_scheduled",
                "service_reminder",
                "service_completed",
                "service_feedback",
                "payment_received",
                "payment_pending",
                "payment_failed",
                "customer_registered",
                "customer_verified",
                "system_alert",
                "account_updated",
                "password_changed",
                "message",
                "reminder",
                "announcement"
            )
            .required(),
        title: Joi.string().max(200).required(),
        message: Joi.string().max(1000).required(),
        relatedEntity: Joi.string().custom(objectId).optional(),
        relatedEntityModel: Joi.string()
            .valid(
                "LeadManagement",
                "InventoryRequest",
                "Order",
                "Service",
                "Product",
                "Customer",
                "Payment"
            )
            .optional(),
        metadata: Joi.object().optional(),
        priority: Joi.string().valid("low", "medium", "high", "urgent").default("medium"),
        actionUrl: Joi.string().uri({ relativeOnly: true }).optional(),
        channels: Joi.object({
            inApp: Joi.boolean().default(true),
            email: Joi.boolean().default(false),
            sms: Joi.boolean().default(false),
            push: Joi.boolean().default(false),
        }).optional(),
        expiresAt: Joi.date().greater("now").optional(),
    }),

    // Get Notifications Query
    getNotifications: Joi.object({
        isRead: Joi.boolean(),
        type: Joi.string(),
        priority: Joi.string().valid("low", "medium", "high", "urgent"),
        startDate: Joi.date(),
        endDate: Joi.date().min(Joi.ref("startDate")),
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(20),
        sortBy: Joi.string().valid("createdAt", "priority").default("createdAt"),
        sortOrder: Joi.string().valid("asc", "desc").default("desc"),
    }),

    // Notification ID
    notificationId: Joi.object({
        id: Joi.string().custom(objectId).required(),
    }),
};

module.exports = notificationValidation;