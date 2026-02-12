const express = require("express");
const router = express.Router();
const {createProduct,
  getProduct,
  getProducts,
  getFeaturedProducts,
  getProductsByCategory,
  updateProduct,
  deleteProduct} = require("../controllers/productController");
const { validateRequest, validateQuery, validateParams } = require("../middlewares/validateRequest");
const productValidation = require("../validations/productValidation");
const upload = require("../utils/multer");

// Create product
router.post(
  "/",
    upload.fields([{ name: "images", maxCount: 5 }]),
  validateRequest(productValidation.createProduct),
  createProduct
);

// Get all products with filters
router.get(
  "/",
  validateQuery(productValidation.getProducts),
  getProducts
);

// Get featured products
router.get("/featured", getFeaturedProducts);

// Get products by category
router.get("/category/:category", getProductsByCategory);

// Get single product
router.get(
  "/:id",
  validateParams(productValidation.productId),
  getProduct
);

// Update product
router.put(
  "/:id",
  validateParams(productValidation.productId),
     upload.fields([{ name: "images", maxCount: 5 }]),
  validateRequest(productValidation.updateProduct),
  updateProduct
);

// Delete product
router.delete(
  "/:id",
  validateParams(productValidation.productId),
  deleteProduct
);

module.exports = router;