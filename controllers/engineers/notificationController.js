
const Notification = require("../../models/Notification");
const NotificationService = require("../../utils/notificationService");

exports.getNotifications = async (req, res) => {
    try {
        const userId = req.user.id
        const userModel = "ServiceEngineer" // Assuming auth middleware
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

exports.markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        // if (notification.recipient.toString() !== req.user.id) {
        //     return res.status(403).json({
        //         success: false,
        //         message: "Access denied",
        //     });
        // }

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