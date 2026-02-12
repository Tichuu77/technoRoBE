

const express = require("express");
const router = express.Router();
const { validateRequest } = require("../../middlewares/validateRequest");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

const  {getOrder,
    getOrders,
    updateOrderStatus,
    deleteOrder,
    assignOrder} = require("../../controllers/admins/orderController");
// const { orderValidation } = require("../../validations/orderValidation");

router.use(authenticate,authorize("admin"));
router.get("/:orderId",   getOrder );
router.get("/",  getOrders );
router.patch("/:orderId", updateOrderStatus );
router.delete("/:orderId",deleteOrder );
router.put("/assign-order",assignOrder );


module.exports = router;