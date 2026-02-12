//amcPlanRoutes

const express = require("express");
const router = express.Router();
const Amcplan=require("../../controllers/admins/amcPlanController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const upload=require("../../utils/multer");
const {validateRequest}=require("../../middlewares/validateRequest");
const amcPlanSchema =require("../../validations/adminamcPlanvalidation")
const { idParamSchema } = require('../../validations/serviceValidation');


router.get("/",authenticate,authorize("admin"),Amcplan.getAllAmcPlans);
router.get("/durations",authenticate,authorize("admin"),Amcplan.getAllDurations);
router.post("/createAmcPlan",authenticate,authorize("admin"),
upload.fields([{ name: "images", maxCount: 5 }]),
validateRequest(amcPlanSchema.createamcPlan),
Amcplan.createAmcplan);

router.put(
  "/update/:id",
  authenticate,
  authorize("admin"),
  upload.fields([{ name: "images", maxCount: 5 }]),
  validateRequest(idParamSchema, 'params'),
  validateRequest(amcPlanSchema.updatePlan),
  Amcplan.updateAMCPlan
)

,
// Get amcPlan by ID
router.get(
    '/:id',
    authenticate, authorize("admin"),
    validateRequest(idParamSchema, 'params'),
   Amcplan.getamcPlandById
);


module.exports = router;