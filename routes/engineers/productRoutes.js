const express = require("express");
const router = express.Router();
const {getProducts,
  getFeaturedProducts,
  getProductsByCategory,
  getProduct,} = require("../../controllers/productController");
const { validateRequest, validateQuery, validateParams } = require("../../middlewares/validateRequest");
const productValidation = require("../../validations/productValidation");
const upload = require("../../utils/multer");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");


// Get all products with filters
router.get(
  "/",
    authenticate, authorize("engineer"),
  validateQuery(productValidation.getProducts),
 getProducts
);

// Get featured products
router.get("/featured",   authenticate, authorize("engineer"),getFeaturedProducts);

// Get products by category
router.get("/category/:category",   authenticate, authorize("engineer"),getProductsByCategory);

// Get single product
router.get(
  "/:id",
    authenticate, authorize("engineer"),
  validateParams(productValidation.productId),
 getProduct
);



module.exports = router;