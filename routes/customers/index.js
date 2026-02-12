const express = require("express");
const customerRoutes = require("./customerRoutes");
const customerAuthRoutes = require("./customerAuthRoutes");
const customerWishlistRoutes = require("./wishlistRoutes");
const customerOrderRoutes = require("./ordersRoutes");
const customerProductReviewRoutes = require("./productReviewRoutes");
const customerServicesReviewRoutes = require("./servicesReviewRoutes");
const popularCityRoute = require("./cityRoute");
const customerAddressRoutes = require("./addressRoutes");
const customerHomePageRoutes=require("./homeRotes")
const customerBlogRouters = require("./blog");
const serviceRequestRoutes = require("./serviceRequestRoutes");
const router = express();

// customerRoutes
router.use("/", customerRoutes)
router.use("/auth", customerAuthRoutes)
router.use("/wishlist", customerWishlistRoutes);
router.use("/order", customerOrderRoutes)
router.use("/productReview", customerProductReviewRoutes)
router.use("/servicesReview", customerServicesReviewRoutes)
router.use("/city",popularCityRoute)
router.use("/address", customerAddressRoutes);
router.use("/home",customerHomePageRoutes);
router.use("/serviceRequest", serviceRequestRoutes);
router.use("/blog", customerBlogRouters);


module.exports = router;


