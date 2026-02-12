const express = require("express");
const router = express.Router();
const { getProducts ,getFeaturedByCategory} = require("../../controllers/customers/homeController");

router.get("/product", getProducts);
router.get("/feature",getFeaturedByCategory);


module.exports = router;
