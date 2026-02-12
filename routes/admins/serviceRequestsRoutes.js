const express = require("express");
const { authorize, authenticate } = require("../../middlewares/authMiddleware");
const router = express.Router();
const serviceRequests  = require("../../controllers/admins/serviceRequestController");

router.get("/getAllServiceRequests",authenticate, authorize("admin") ,serviceRequests.getAllServiceRequests)
router.get("/getServiceRequestById/:id",authenticate, authorize("admin") ,serviceRequests.getServiceRequestDetails)
router.patch("/updateServiceRequestStatus/:id",authenticate, authorize("admin") ,serviceRequests.updateServiceRequestStatus)
router.get("/getAllServiceRequestStatus",authenticate, authorize("admin") ,serviceRequests.getAllServiceRequestStatus)

module.exports = router