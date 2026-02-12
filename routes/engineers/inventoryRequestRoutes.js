const express = require("express");
const router = express.Router();
const {createRequest,
  getRequest,
  getRequestStats,
  getPendingRequests,
  getRequestsByEngineer,
  getRequests,
  updateRequest,
  deleteRequest} = require("../../controllers/engineers/inventoryRequestController");
const {
  validateRequest,
  validateQuery,
  validateParams,
} = require("../../middlewares/validateRequest");
const inventoryRequestValidation = require("../../validations/inventoryRequestValidator");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

// Create request
router.post(
  "/",
    authenticate, authorize("engineer"),
  validateRequest(inventoryRequestValidation.createRequest),
 createRequest
);

// Get all requests with filters
router.get(
  "/",
    authenticate, authorize("engineer"),
  validateQuery(inventoryRequestValidation.getRequests),
 getRequests
);

// Get statistics
router.get("/stats",getRequestStats);

// Get pending requests
router.get("/pending",getPendingRequests);

// Get requests by engineer
router.get("/engineer/:engineerId",getRequestsByEngineer);

// Get single request
router.get(
  "/:id",
   authenticate, authorize("engineer"),
  validateParams(inventoryRequestValidation.requestId),
 getRequest
);

// Update request
router.put(
  "/:id",
  validateParams(inventoryRequestValidation.requestId),
  validateRequest(inventoryRequestValidation.updateRequest),
 updateRequest
);



// Delete request
router.delete(
  "/:id",
  validateParams(inventoryRequestValidation.requestId),
 deleteRequest
);

module.exports = router;