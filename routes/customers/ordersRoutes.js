
const express = require("express");
const router = express.Router();
const { validateRequest } = require("../../middlewares/validateRequest");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

const {
  getOrders,
  createOrder,
  getOrder,
  cancelOrder,
  deleteOrder,
  increaseQuantity,
  decreaseQuantity,
  addToCart,
  removeFromCart,
  getCart,
  createService,
  cancelServiceByCustomer,
  getCustomerServicesHistory,
  createAmcPlan,
  getLeadById,
  verifyRazorPayPayment,
  createRazorPayOrder
 
} = require("../../controllers/customers/ordersController");

const { orderValidation } = require("../../validations/orderValidation");


// 🔐 AUTH
router.use(authenticate, authorize("customer"));

/* ================= CART ROUTES ================= */
router.post("/add-to-cart", addToCart);
router.get("/get-items/cart", getCart);

router.patch("/cart/increase", increaseQuantity);
router.patch("/cart/decrease", decreaseQuantity);

router.delete("/remove-item/cart", removeFromCart);


/* ================= ORDER ROUTES ================= */
router.get("/get-all", getOrders);

router.post(
  "/create",

  validateRequest(orderValidation, "body"),
  createOrder
);

router.post(
  "/razorpay/create-order",

  createRazorPayOrder
);
router.post(
  "/razorpay/verify-order",

  verifyRazorPayPayment
);

router.patch("/cancel-order/:orderId", cancelOrder);


/* ================= SERVICE ROUTES ================= */
router.post("/create/service-request", createService);
router.patch("/cancel/service/:id", cancelServiceByCustomer);
router.get("/services/history", getCustomerServicesHistory);
router.post("/create/Amc", createAmcPlan);
router.get("/get/service/:id", getLeadById);


/* ================= SINGLE ORDER (⚠️ ALWAYS LAST) ================= */
router.get("/:orderId", getOrder);

module.exports = router;
