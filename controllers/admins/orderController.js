const LeadManagement = require("../../models/LeadManagementModel")
const Customer = require("../../models/customerModel")
const Product = require("../../models/productModel")
const Order = require("../../models/orderModel")
const Vendor = require("../../models/vendorModel")
const Manufacturer = require("../../models/Manufacturer")


exports.getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
            .populate("customer", "name email phone")
            .populate("items.productId", "name category images")
            .populate("services.serviceId", "name category");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: order,
        });
    } catch (error) {
        console.error("Error fetching order:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch order",
            error: error.message,
        });
    }
}

exports.getOrders = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            status,
            customerId,
            startDate,
            endDate,
            search // ✅ search query
        } = req.query;

        const query = {};

        // 🔹 Filter by status
        if (status) query.orderStatus = status;

        // 🔹 Filter by customer ID
        if (customerId) query.customer = customerId;

        // 🔹 Filter by date range
        if (startDate || endDate) {
            query.orderedDate = {};
            if (startDate) query.orderedDate.$gte = new Date(startDate);
            if (endDate) query.orderedDate.$lte = new Date(endDate);
        }

        // 🔹 Search logic
        if (search) {
            const customerMatches = await Customer.find({
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                    { phone: { $regex: search, $options: "i" } }
                ]
            }).select("_id");

            const customerIds = customerMatches.map((c) => c._id);

            query.$or = [
                { orderId: { $regex: search, $options: "i" } },
                { customer: { $in: customerIds } }
            ];
        }

        // 🔹 Fetch paginated results
        const orders = await Order.find(query)
            .populate("customer", "name email phone")
            .sort({ orderedDate: -1 })
            .limit(Number(limit))
            .skip((Number(page) - 1) * Number(limit))
            .lean();

        const count = await Order.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: orders,
            totalPages: Math.ceil(count / limit),
            currentPage: Number(page),
            totalOrders: count
        });
    } catch (error) {
        console.error("Error fetching orders:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch orders",
            error: error.message
        });
    }
};


exports.updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const validStatuses = [
            "pending",
            "confirmed",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "refunded",
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status",
            });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { orderStatus: status },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: order,
        });
    } catch (error) {
        console.error("Error updating order status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update order status",
            error: error.message,
        });
    }
}

exports.deleteOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        // Only allow cancellation of pending or confirmed orders
        if (!["pending", "confirmed"].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel order with status: ${order.orderStatus}`,
            });
        }

        // Restore product stock
        for (const item of order.items) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: item.quantity },
            });
        }

        order.orderStatus = "cancelled";
        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            data: order,
        });
    } catch (error) {
        console.error("Error cancelling order:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to cancel order",
            error: error.message,
        });
    }
}

exports.assignOrder = async (req, res) => {
    try {
        const { orderId, vendorId, manufacturerId } = req.body;

        // VALIDATE INPUT
        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required",
            });
        }

        if (vendorId && manufacturerId) {
            return res.status(400).json({
                success: false,
                message: "You can assign either Vendor OR Manufacturer, not both",
            });
        }

        if (!vendorId && !manufacturerId) {
            return res.status(400).json({
                success: false,
                message: "Provide either Vendor ID or Manufacturer ID",
            });
        }

        // CHECK ORDER
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        // ----------------------------
        // ASSIGN TO VENDOR
        // ----------------------------
        if (vendorId) {
            const vendor = await Vendor.findById(vendorId);
            if (!vendor) {
                return res.status(404).json({
                    success: false,
                    message: "Vendor not found",
                });
            }

            // Update fields
            order.assignedVendorId = vendorId;
            order.assignedManufacturerId = null;
            order.orderStatus = "assigned";

            order.statusHistory.push({
                status: "assigned",
                updatedBy: "Admin",
                updatedById: req.user.id,
                note: "Order assigned to vendor"
            });

            await order.save();

            return res.status(200).json({
                success: true,
                message: "Order assigned to vendor successfully",
                order,
            });
        }

        // ----------------------------
        // ASSIGN TO MANUFACTURER
        // ----------------------------
        if (manufacturerId) {
            const manufacturer = await Manufacturer.findById(manufacturerId);
            if (!manufacturer) {
                return res.status(404).json({
                    success: false,
                    message: "Manufacturer not found",
                });
            }

            order.assignedManufacturerId = manufacturerId;
            order.assignedVendorId = null;
            order.orderStatus = "assigned";

            order.statusHistory.push({
                status: "assigned",
                updatedBy: "Admin",
                updatedById: req.user.id,
                note: "Order assigned to manufacturer"
            });

            await order.save();

            return res.status(200).json({
                success: true,
                message: "Order assigned to manufacturer successfully",
                order,
            });
        }

    } catch (err) {
        console.error("Error assigning order:", err);
        res.status(500).json({
            success: false,
            message: "Error assigning order",
            error: err.message,
        });
    }
};
