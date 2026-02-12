const express = require("express");
const router = express.Router();

const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const { validateRequest } = require("../../middlewares/validateRequest");

const {
  addAddress,
  updateAddress,
  deleteAddress,
  getAddresses
} = require("../../controllers/customers/addressController");

const {
  addAddressValidation,
  updateAddressValidation
} = require("../../validations/customerAddressValidation");

router.use(authenticate, authorize("customer"));

router.post(
  "/add",
  validateRequest(addAddressValidation, "body"),
  addAddress
);

router.get("/", getAddresses);

router.put(
  "/:addressId",
  validateRequest(updateAddressValidation, "body"),
  updateAddress
);

router.delete("/:addressId", deleteAddress);

module.exports = router;
