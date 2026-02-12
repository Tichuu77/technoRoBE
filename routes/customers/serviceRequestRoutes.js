const express = require("express");
const router = express.Router();
const serviceRequest = require("../../controllers/customers/serviceRequestController");

router.post("/create",  serviceRequest.createServiceRequest);
router.get("/get-service-types",   serviceRequest.getServiceTypes);
router.get("/get-service-names/:serviceType",  serviceRequest.getServiceNames);

module.exports = router;