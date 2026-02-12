

const express = require("express");
const router = express.Router();
const {getCustomers,
  getCustomerStats,
  getActiveCustomers,
  getCustomersByCity,
  getCustomer,blockCustomer,
  activateCustomer,
  deleteCustomer} = require("../../controllers/admins/customerController");
const {
  validateRequest,
  validateQuery,
  validateParams,
} = require("../../middlewares/validateRequest");
const customerValidation = require("../../validations/customerValidation");
const upload = require("../../utils/multer");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");


//Defining security boundary

router.use(authenticate,authorize("admin"));

// Get all customers with filters
router.get(
  "/",
  validateQuery(customerValidation.getCustomers),
  getCustomers
);

// Get customer statistics
router.get("/stats", getCustomerStats);

// Get active customers
router.get("/active",  getActiveCustomers);

// Get customers by city
router.get("/city/:city",getCustomersByCity);

// Get single customer
router.get(
  "/:id",
 
  validateParams(customerValidation.customerId),
  getCustomer
);





// Block customer
router.patch(
  "/:id/block",
  validateParams(customerValidation.customerId),
  blockCustomer
);

// Activate customer
router.patch(
  "/:id/activate",
  validateParams(customerValidation.customerId),
  activateCustomer
);

// Delete customer
router.delete(
  "/:id",
  validateParams(customerValidation.customerId),
  deleteCustomer
);

module.exports = router;