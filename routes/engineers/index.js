const express = require("express");
const engineerRoutes = require("./serviceEngineerRoutes");
const engineerLeadManagementRoutes = require("./leadManagementRoutes");
const engineerNotificationRoutes = require("./notificationRoutes");
const engineerProductRoutes = require("./productRoutes");
const engineerInventoryRequestRoutes = require("./inventoryRequestRoutes");
const router = express();

// engineerrs Routes
router.use("/", engineerRoutes)
router.use("/lead", engineerLeadManagementRoutes)
router.use("/notification", engineerNotificationRoutes)
router.use("/product", engineerProductRoutes)
router.use("/inventory-request", engineerInventoryRequestRoutes)


module.exports = router;