const express = require("express");
const manufacturerAuthRoutes = require("./manufacturerAuthRoutes");
const manufacturerProductRoutes = require("./productRoutes");
const manufacturerInventoryRoutes = require("./inventoryRoutes");
const manufacturerOrdersRoutes = require("./ordersRoutes");
const router = express();

// manufacturer routes
router.use("/", manufacturerAuthRoutes)
router.use("/product", manufacturerProductRoutes)
router.use("/inventory", manufacturerInventoryRoutes)
router.use("/orders", manufacturerOrdersRoutes)

module.exports = router;