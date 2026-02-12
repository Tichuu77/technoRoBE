const adminRoutes = require("./adminRoutes");
const adminManufacturerRoutes = require("./manufacturerRoutes");
const adminVendorRoutes = require("./adminvendorRoutes");
const adminEngineerRoutes = require("./engineerRoutes");
const adminProductRoutes = require("./productRoutes");
const adminServicesRoutes = require("./serviceRoutes");
const adminLeadManagementRoutes = require("./leadManagementRoutes");
const adminOrderRoutes = require("./orderRoutes");
const adminPopularCities = require("./popularCityRoutes");
const adminCustomerRoutes = require("./customerRoutes");
const adminNewServiceRouter = require("./newService.Router");
const adminServiceCategoryRouter = require("./serviceCategoryRouter");
const adminAmcPlanRoute = require("./amcPlanRoutes");
const adminServiceRequestRoutes = require("./serviceRequestsRoutes");
const express = require("express");
const router = express();


// adminRoutes
router.use("/", adminRoutes)
router.use("/manufacturer", adminManufacturerRoutes)
router.use("/vendor", adminVendorRoutes)
router.use("/engineer", adminEngineerRoutes)
router.use("/product", adminProductRoutes)
router.use("/service", adminServicesRoutes)
router.use("/lead", adminLeadManagementRoutes)
router.use("/order", adminOrderRoutes)
router.use("/popularCities", adminPopularCities)
router.use("/customer", adminCustomerRoutes)
router.use("/newservice",adminNewServiceRouter);
router.use("/servicecategory",adminServiceCategoryRouter);
router.use("/amcPlan",adminAmcPlanRoute);
router.use("/serviceRequest", adminServiceRequestRoutes);


module.exports = router;