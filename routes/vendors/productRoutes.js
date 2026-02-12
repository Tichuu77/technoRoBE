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
const validateMultipart = require("../../middlewares/validateMultipart");


// Create product
router.post(
    "/",
    authenticate, authorize("vendor"),
    upload.fields([{ name: "images", maxCount: 5 }]),
    validateRequest(productValidation.createProduct),
    createProduct
);

// Get all products with filters
router.get(
    "/",
    authenticate, authorize("vendor"),
    validateQuery(productValidation.getProducts),
    getProducts
);

// Get featured products
router.get("/featured", authenticate, authorize("vendor"), getFeaturedProducts);

// Get products by category
router.get("/category/:category", authenticate, authorize("vendor"), getProductsByCategory);

// Get single product
router.get(
    "/:id",
    authenticate, authorize("vendor"),
    validateParams(productValidation.productId),
    getProduct
);

// Update product
// router.put(
//     "/:id",
//     authenticate, authorize("vendor"),
//     // validateParams(productValidation.productId),
//     // 
//     upload.fields([{ name: "images", maxCount: 5 }]),
   
//     updateProduct
// );
router.put(
    "/:id",
    authenticate,
    authorize("vendor"),
    upload.fields([{ name: "images", maxCount: 5 }]),  // multer FIRST
    validateParams(productValidation.productId),        // validator AFTER multer
    updateProduct,
    validateMultipart(productValidation.updateProduct),
);

// Delete product
router.delete(
    "/:id",
    authenticate, authorize("vendor"),
    validateParams(productValidation.productId),
    deleteProduct
);
router.patch(
    "/:id",
    authenticate, authorize("vendor"),

    acceptRejectProduct
);

module.exports = router;