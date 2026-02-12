
const express = require("express");
const { validateParams, validateRequest } = require("../../middlewares/validateRequest");
const inventoryRequestValidation = require("../../validations/inventoryRequestValidator");
const { approveRequest,
     rejectRequest, 
     issueRequest, 
     addStock, 
     getLowStockProducts, 
     getRequests, 
     getVendorStockSummary } = require("../../controllers/vendors/inventoryControllers");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const router = express.Router();

// Approve request
router.patch(
    "/:id/approve",
    authenticate,
    authorize("vendor"),
    validateParams(inventoryRequestValidation.requestId),
    validateRequest(inventoryRequestValidation.approveRequest),
    approveRequest
);

// Reject request
router.patch(
    "/:id/reject",
    authenticate,
    authorize("vendor"),
    validateParams(inventoryRequestValidation.requestId),
    validateRequest(inventoryRequestValidation.rejectRequest),
    rejectRequest
);

// Issue items
router.patch(
    "/:id/issue",
    authenticate,
    authorize("vendor"),
    validateParams(inventoryRequestValidation.requestId),
    validateRequest(inventoryRequestValidation.issueRequest),
    issueRequest
);

router.post("/add-stock/:productId", authenticate,authorize("vendor"), addStock)
router.get("/get/low-stocks", authenticate,authorize("vendor"), getLowStockProducts)
router.get("/get/all-request", authenticate,authorize("vendor"), getRequests)
router.get("/get/stock-summary", authenticate,authorize("vendor"), getVendorStockSummary)

module.exports = router;