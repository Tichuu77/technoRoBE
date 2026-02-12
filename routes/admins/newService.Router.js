const express = require("express");
const router = express.Router();
const {
  createService,viewAllService,viewServiceById,deleteService,updateService,
} = require("../../controllers/admins/newService.Controller");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const upload = require("../../utils/multer");


router.post("/create", authenticate, authorize("admin"), upload.fields([{ name: "images", maxCount: 5 }]), createService);
router.get("/view", authenticate, authorize("admin"), viewAllService);
router.get("/view/:id", authenticate, authorize("admin"), viewServiceById);
router.put("/update/:id", authenticate, authorize("admin"),upload.fields([{ name: "images", maxCount: 5 }]), updateService);
router.patch("/remove/:id", authenticate, authorize("admin"), deleteService);

module.exports = router;
