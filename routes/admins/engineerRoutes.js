
const express = require("express");
const { createEngineer, 
    getAllEngineers, 
    getEngineerById, 
    updateEngineer,
    deleteEngineer, 
    toggleStatus,
    toggleEngineerVerification
 } = require("../../controllers/admins/engineerController");
const router = express.Router();

const { authenticate, authorize } = require("../../middlewares/authMiddleware");

router.post("/", authenticate, authorize("admin"), createEngineer);
router.get("/", authenticate, authorize("admin"),getAllEngineers);
router.get("/:id", authenticate, authorize("admin"), getEngineerById);
router.put("/:id", authenticate, authorize("admin"), updateEngineer);
router.delete("/:id", authenticate, authorize("admin"), deleteEngineer);
router.patch("/toggle-status/:id", authenticate, authorize("admin"), toggleStatus);

// ✅ Accept / Reject engineer
router.patch("/toggle-verification/:id/:status", toggleEngineerVerification);

// ✅ Activate / Deactivate engineer



module.exports = router;