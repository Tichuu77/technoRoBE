


const Customer = require("../../models/customerModel")
const Product = require("../../models/productModel")
const Order = require("../../models/orderModel")




exports.getOrders = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            status,
            customerId,
            
          
            startDate,
            endDate,
            search
        } = req.query;

        const query = {};

        const assignManufacturerId = req.user.id
        // 🔹 Filter by status
        if (status) query.orderStatus = status;

        // 🔹 Filter by customer ID
        if (customerId) query.customer = customerId;

        // 🔹 Filter by assigned vendor ID
        // if (assignVendorId) query.assignedVendorId = assignVendorId;

        // 🔹 Filter by assigned manufacturer ID
        if (assignManufacturerId) query.assignedManufacturerId = assignManufacturerId;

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
            .populate("assignedVendorId", "name email phone businessName")
            .populate("assignedManufacturerId", "name email phone businessName")
            .populate("items.productId", "name brand category price images")
            // .populate("services.serviceId", "name description price")
            .sort({ orderedDate: -1 })
            .limit(Number(limit))
            .skip((Number(page) - 1) * Number(limit))
            .lean();

        const count = await Order.countDocuments(query);

        // 🔹 Calculate order statistics
        const baseQuery = { ...query };
        delete baseQuery.orderStatus; // Remove status filter for statistics

        const [newOrders, inProgressOrders, completedOrders] = await Promise.all([
            // New Orders: pending, confirmed
            Order.countDocuments({
                ...baseQuery,
                orderStatus: { $in: ["pending", "confirmed"] }
            }),

            // In Progress Orders: processing, shipped
            Order.countDocuments({
                ...baseQuery,
                orderStatus: { $in: ["processing", "shipped"] }
            }),

            // Completed Orders: delivered
            Order.countDocuments({
                ...baseQuery,
                orderStatus: "delivered"
            })
        ]);

        // 🔹 Calculate cancelled and refunded separately
        const [cancelledOrders, refundedOrders] = await Promise.all([
            Order.countDocuments({ ...baseQuery, orderStatus: "cancelled" }),
            Order.countDocuments({ ...baseQuery, orderStatus: "refunded" })
        ]);

        return res.status(200).json({
            success: true,
            data: orders,
            pagination: {
                totalPages: Math.ceil(count / limit),
                currentPage: Number(page),
                totalOrders: count,
                limit: Number(limit),
                hasNextPage: Number(page) < Math.ceil(count / limit),
                hasPrevPage: Number(page) > 1
            },
            statistics: {
                newOrders,           // pending + confirmed
                inProgressOrders,    // processing + shipped
                completedOrders,     // delivered
                cancelledOrders,     // cancelled
                refundedOrders,      // refunded
                totalOrders: newOrders + inProgressOrders + completedOrders + cancelledOrders + refundedOrders
            }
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
exports.ConfirmOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const manufacturerId = req.user.id; // vendor logged in

        // 1️⃣ Find the order
        const order = await Order.findById(orderId).populate("items.productId");

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        // 2️⃣ Check if this vendor is assigned
        if (!order.assignedManufacturerId || order.assignedManufacturerId.toString() !== manufacturerId) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this order"
            });
        }

        // 3️⃣ Only pending/assigned orders can be confirmed
        if (!["pending", "assigned"].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Order cannot be confirmed from current status: ${order.orderStatus}`
            });
        }

        // 4️⃣ Stock validation
        for (const item of order.items) {
            const product = await Product.findById(item.productId);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: `Product not found: ${item.name}`
                });
            }

            // if (product.stock < item.quantity) {
            //     return res.status(400).json({
            //         success: false,
            //         message: `Not enough stock for product ${item.name}. Available: ${product.stock}, Required: ${item.quantity}`
            //     });
            // }
        }

        // 5️⃣ Deduct stock from each product
        for (const item of order.items) {
            const product = await Product.findById(item.productId);
            // product.stock -= item.quantity;
            await product.save();
        }

        // 6️⃣ Update order status → confirmed
        order.orderStatus = "confirmed";
        order.statusHistory.push({
            status: "confirmed",
            updatedBy: "Manufacturer",
            updatedById: manufacturerId,
            note: "Order confirmed by manufacturer"
        });

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order confirmed successfully. Stock updated.",
            order
        });

    } catch (error) {
        console.error("Error confirming vendor order:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};



exports.RejectOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const manufacturerId = req.user.id; // vendor logged in

        // 1️⃣ Find the order
        const order = await Order.findById(orderId).populate("items.productId");

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        // 2️⃣ Check if this vendor is assigned
        if (!order.assignedManufacturerId || order.assignedManufacturerId.toString() !== manufacturerId) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this order"
            });
        }

        // 3️⃣ Only pending/assigned orders can be confirmed
        if (!["pending", "assigned"].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Order cannot be confirmed from current status: ${order.orderStatus}`
            });
        }

        // 4️⃣ Stock validation
        for (const item of order.items) {
            const product = await Product.findById(item.productId);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: `Product not found: ${item.name}`
                });
            }

            // if (product.stock < item.quantity) {
            //     return res.status(400).json({
            //         success: false,
            //         message: `Not enough stock for product ${item.name}. Available: ${product.stock}, Required: ${item.quantity}`
            //     });
            // }
        }

        // 5️⃣ Deduct stock from each product
        for (const item of order.items) {
            const product = await Product.findById(item.productId);
            // product.stock -= item.quantity;
            await product.save();
        }

        // 6️⃣ Update order status → confirmed
        order.orderStatus = "rejected";
        order.statusHistory.push({
            status: "rejected",
            updatedBy: "Manufacturer",
            updatedById: manufacturerId,
            note: "Order rejecetd by manufacturer"
        });

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order rejected successfully",
            order
        });

    } catch (error) {
        console.error("Error confirming vendor order:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};




exports.assignDeliveryPartner = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { partnerName } = req.body; // partner info

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        // Only confirmed orders can be assigned
        if (order.orderStatus !== "confirmed") {
            return res.status(400).json({
                success: false,
                message: "Order must be confirmed before assigning a delivery partner",
            });
        }

        order.deliveryPartner = partnerName;
        // order.deliveryPartnerId = partnerId; // if you want to store ID
        order.orderStatus = "assigned_deliveryPartner";

        order.statusHistory.push({
            status: "assigned_deliveryPartner",
            updatedBy: "Vendor",
            updatedById: req.user.id,
            note: `Delivery partner assigned: ${partnerName}`,
        });

        await order.save();

        res.status(200).json({
            success: true,
            message: "Delivery partner assigned successfully",
            order,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.markPickedUp = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        if (order.orderStatus !== "assigned_deliveryPartner") {
            return res.status(400).json({
                success: false,
                message: "Order must be assigned before pickup",
            });
        }

        order.orderStatus = "pickedUp_by_deliveryPartner";

        order.statusHistory.push({
            status: "pickedUp_by_deliveryPartner",
            updatedBy: "Manufacturer",
            updatedById: req.user.id,
            note: "Order picked up",
        });

        await order.save();

        res.status(200).json({
            success: true,
            message: "Order marked as picked up",
            order,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.markShipped = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        if (order.orderStatus !== "pickedUp_by_deliveryPartner") {
            return res.status(400).json({
                success: false,
                message: "Order must be picked up before shipping",
            });
        }

        order.orderStatus = "shipped";

        order.statusHistory.push({
            status: "shipped",
            updatedBy: "Manufacturer",
            updatedById: req.user.id,
            note: "Order shipped",
        });

        await order.save();

        res.status(200).json({
            success: true,
            message: "Order marked as shipped",
            order,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.markOutForDelivery = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        if (order.orderStatus !== "shipped") {
            return res.status(400).json({
                success: false,
                message: "Order must be shipped before out-for-delivery",
            });
        }

        order.orderStatus = "out_for_delivery";

        order.statusHistory.push({
            status: "out_for_delivery",
            updatedBy: "Manufacturer",
            updatedById: req.user.id,
            note: "Order out for delivery",
        });

        await order.save();

        res.status(200).json({
            success: true,
            message: "Order marked as out for delivery",
            order,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.markDelivered = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        if (order.orderStatus !== "out_for_delivery") {
            return res.status(400).json({
                success: false,
                message: "Order must be out for delivery before marking delivered",
            });
        }

        order.orderStatus = "delivered";

        order.statusHistory.push({
            status: "delivered",
            updatedBy: "Manufacturer",
            updatedById: req.user.id,
            note: "Order delivered successfully",
        });

        await order.save();

        res.status(200).json({
            success: true,
            message: "Order delivered successfully",
            order,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
