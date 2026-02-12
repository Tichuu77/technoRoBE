const express = require("express");
const router = express.Router();
const {
  createCustomer,
  getCustomer,
  updateCustomer,
  getAllServices,
  getProducts,
  getMostSellingProducts,
  getProductsGroupedByCategory,
  getServicesByCategoryPaginated,
  getProduct,
  getServiceById,
  getNewService,
  getByIdService,
  deleteAccount,
  ViewAllAMCService,
  viewByIdAMCService,ViewAllServiceByServiceCategory,
} = require("../../controllers/customers/customerController");
const {
  validateRequest,
  // validateQuery,
  // validateParams,
} = require("../../middlewares/validateRequest");
const customerValidation = require("../../validations/customerValidation");
const upload = require("../../utils/multer");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// Create customer with profile image
router.post(
  "/",
  //  authenticate,authorize("customer"),
  upload.single("profileImage"),
  validateRequest(customerValidation.createCustomer),
  createCustomer,
);

// Get single customer
router.get(
  "/",
  authenticate,
  authorize("customer"),
  // validateParams(customerValidation.customerId),
  getCustomer,
);

// Update customer
router.put(
  "/update",
  authenticate,
  authorize("customer"),
  // validateParams(customerValidation.customerId),
  upload.single("profileImage"),
  validateRequest(customerValidation.updateCustomer),
  updateCustomer,
);

router.get(
  "/services/get-all",
  //  authenticate,authorize("customer"),
  getAllServices,
);
router.get(
  "/products/get-all",
  //  authenticate,authorize("customer"),
  getProducts,
);
router.get(
  "/products/most-selling",
  //  authenticate,authorize("customer"),
  getMostSellingProducts,
);
router.get(
  "/products/category-wise",
  //  authenticate,authorize("customer"),
  getProductsGroupedByCategory,
);
router.get(
  "/services/category-wise",
  //  authenticate,authorize("customer"),
  getServicesByCategoryPaginated,
);
router.get(
  "/product/:id",
  //  authenticate,authorize("customer"),
  getProduct,
);
router.get(
  "/service/:id",
  //  authenticate,authorize("customer"),
  getServiceById,
);

// DELETE ACCOUNT
router.delete(
  "/delete-account",
  authenticate,
  authorize("customer"),
  deleteAccount,
);

//NewService
router.get(
  "/view-all-service",
  authenticate,
  authorize("customer"),
  getNewService,
);
router.get(
  "/view-service/:id",
  authenticate,
  authorize("customer"),
  getByIdService,
);

router.get(
  "/viewallcategoryservice",
  authenticate,
  authorize("customer"),
  ViewAllServiceByServiceCategory,
);


//AMCService
router.get(
  "/view-all-amc-service",
  authenticate,
  authorize("customer"),
  ViewAllAMCService,
);
router.get(
  "/view-amc-service/:id",
  authenticate,
  authorize("customer"),
  viewByIdAMCService,
);

module.exports = router;
