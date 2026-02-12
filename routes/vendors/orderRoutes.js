const express = require("express");
const   router = express.Router();
const {
    getOrders,
    vendorConfirmOrder,
    assignDeliveryPartner,
    markPickedUp,
    markShipped,
    markOutForDelivery,
    markDelivered,
    RejectOrder,
    feedback
} = require("../../controllers/vendors/orderController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// 🔐 Middleware (example)
// const { authVendor, authAdmin, authDeliveryPartner } = require("../middleware/auth");

// ===============================
// 📌 FETCH ORDERS (Admin/Vendor/Manufacturer)
// ===============================
router.get("/", authenticate, authorize("vendor"), getOrders);


// ===============================
// 📌 VENDOR CONFIRM ORDER
// ===============================
router.put("/:orderId/vendor-confirm", authenticate, authorize("vendor"), vendorConfirmOrder);
router.put("/:orderId/reject", authenticate, authorize("vendor"), RejectOrder);


// ===============================
// 📌 ASSIGN DELIVERY PARTNER (Vendor/Admin)
// ===============================
router.put("/:orderId/assign-delivery-partner", authenticate,authorize("vendor"), assignDeliveryPartner);


// ===============================
// 📌 DELIVERY STATUS UPDATES
// ===============================

// PICKED UP
router.put("/:orderId/picked-up", authenticate,authorize("vendor"), markPickedUp);

// SHIPPED
router.put("/:orderId/shipped", authenticate, authorize("vendor"), markShipped);

// OUT FOR DELIVERY
router.put("/:orderId/out-for-delivery", authenticate,authorize("vendor"), markOutForDelivery);

// DELIVERED
router.put("/:orderId/delivered", authenticate,authorize("vendor"), markDelivered);

router.get("/feedback",authenticate,authorize("vendor"),feedback);


module.exports = router;
