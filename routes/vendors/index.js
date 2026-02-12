const express = require("express");
const vendorRoutes = require("./vendorRoutes");
const vendorProductRoutes = require("./productRoutes");
const vendorLeadRoutes = require("./leadManagementRoutes");
const vendorEngineerRoutes = require("./engineerRoutes");
const vendorInventoryRoutes = require("./inventoryRoutes");
const vendorOrderRoutes = require("./orderRoutes");
const vendorReportAnalysisRoutes = require("./reportAnalysisRoutes");
const vendorDashboard = require("./deshboardRoutes");
const router = express();

// vendosr api
router.use("/", vendorRoutes)
router.use("/dashboard",vendorDashboard);
router.use("/product", vendorProductRoutes)
router.use("/lead", vendorLeadRoutes)
router.use("/engineer", vendorEngineerRoutes)
router.use("/inventory", vendorInventoryRoutes)
router.use("/orders", vendorOrderRoutes)
router.use("/report-analysis",vendorReportAnalysisRoutes);

module.exports = router;