const express = require("express");
const router = express.Router();
const {createProduct,
    getProducts,
    getFeaturedProducts,
    getProductsByCategory,
    getProduct,
    updateProduct,
    deleteProduct,
    acceptRejectProduct} = require("../../controllers/productController");
const { validateRequest, validateQuery, validateParams } = require("../../middlewares/validateRequest");
const productValidation = require("../../validations/productValidation");
const upload = require("../../utils/multer");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// Create product
router.post(
    "/",
    authenticate, authorize("admin"),
    upload.fields([{ name: "images", maxCount: 5 }]),
    validateRequest(productValidation.createProduct),
    createProduct
);

// Get all products with filters
router.get(
    "/",
       authenticate, authorize("admin"),
    validateQuery(productValidation.getProducts),
    getProducts
);

// Get featured products
router.get("/featured",   authenticate, authorize("admin"), getFeaturedProducts);

// Get products by category
router.get("/category/:category",    authenticate, authorize("admin"), getProductsByCategory);

// Get single product
router.get(
    "/:id",
       authenticate, authorize("admin"),
    validateParams(productValidation.productId),
    getProduct
);

// Update product
router.put(
    "/:id",
       authenticate, authorize("admin"),
    validateParams(productValidation.productId),
    upload.fields([{ name: "images", maxCount: 5 }]),
    validateRequest(productValidation.updateProduct),
    updateProduct
);

// Delete product
router.delete(
    "/:id",
       authenticate, authorize("admin"),
    validateParams(productValidation.productId),
    deleteProduct
);
router.patch(
    "/:id",
       authenticate, authorize("admin"),
   
    acceptRejectProduct
);

module.exports = router;