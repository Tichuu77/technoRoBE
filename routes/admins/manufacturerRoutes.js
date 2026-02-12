const express = require("express");
const   router = express.Router();
const {
 
    updateManufacturer,
    getAllManufacturers,
    deleteManufacturer,
    manufacturerGetById,
    toggleStatus,
    addManufacturerByAdmin,
    toggleVerification
} = require("../../controllers/admins/manufacturerController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const { registerManufacturerValidation, updateManufacturerValidation } = require("../../validations/manufacturerValidation");
const { validateRequest } = require("../../middlewares/validateRequest");
const upload = require("../../utils/multer");


router.post("/create", authenticate, authorize("admin"),  

 upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]),

addManufacturerByAdmin);

router.put("/update/:id", authenticate, authorize("admin"), upload.fields([
    { name: "gstFile", maxCount: 1 },
    { name: "panFile", maxCount: 1 },
    { name: "aadharFile", maxCount: 1 },
  ]),
 updateManufacturer);
router.get("/details/:id", authenticate, authorize("admin"), manufacturerGetById);


router.get("/all", authenticate, authorize("admin"), getAllManufacturers);
router.delete("/delete/:id", authenticate, authorize("admin"), deleteManufacturer);
router.patch("/toggle-status/:id", authenticate, authorize("admin"), toggleStatus);
router.patch("/toggle-verification/:id/:status",authenticate, authorize("admin"), toggleVerification);
module.exports = router;
