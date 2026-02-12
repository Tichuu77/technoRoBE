const express = require("express");
const router = express.Router();
const {
    getOrders,
    ConfirmOrder,
    assignDeliveryPartner,
    markPickedUp,
    markShipped,
    markOutForDelivery,
    markDelivered,
    getOrder,
    RejectOrder,
    
} = require("../../controllers/manufactures/ordersController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// 🔐 Middleware (example)
// const { authVendor, authAdmin, authDeliveryPartner } = require("../middleware/auth");

// ===============================
// 📌 FETCH ORDERS (Admin/Vendor/Manufacturer)
// ===============================
router.get("/", authenticate, authorize("manufacturer"), getOrders);
router.get("/:orderId",  authenticate, authorize("manufacturer"), getOrder );

// ===============================
// 📌 VENDOR CONFIRM ORDER
// ===============================
router.put("/:orderId/order-confirm", authenticate, authorize("manufacturer"), ConfirmOrder);
router.put("/:orderId/order-reject", authenticate, authorize("manufacturer"), RejectOrder);


// ===============================
// 📌 ASSIGN DELIVERY PARTNER (Vendor/Admin)
// ===============================
router.put("/:orderId/assign-delivery-partner", authenticate,authorize("manufacturer"), assignDeliveryPartner);


// ===============================
// 📌 DELIVERY STATUS UPDATES
// ===============================

// PICKED UP
router.put("/:orderId/picked-up", authenticate,authorize("manufacturer"), markPickedUp);

// SHIPPED
router.put("/:orderId/shipped", authenticate, authorize("manufacturer"), markShipped);

// OUT FOR DELIVERY
router.put("/:orderId/out-for-delivery",  authenticate,authorize("manufacturer"), markOutForDelivery);

// DELIVERED
router.put("/:orderId/delivered", authenticate,authorize("manufacturer"), markDelivered);


module.exports = router;
