const express = require("express");
const router = express.Router();
const { getCityDetailsByName,
        getOnlyCityName,
        getAllServicesForCustomer
 } = require("../../controllers/customers/popularCity");

 router.get("/list",getOnlyCityName)
 router.get("/services",getAllServicesForCustomer)
router.get("/:city", getCityDetailsByName);






module.exports = router;
