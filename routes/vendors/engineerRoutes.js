
const express = require("express");
const { createEngineer, 
    getAllEngineers, 
    getEngineerById,
    getEngineerLeadStats,
    getAllLeadsOfEngineer, 
    updateEngineer,
    deleteEngineer,
     toggleStatus } = require("../../controllers/vendors/engineerController");
const router = express.Router();

const { authenticate, authorize } = require("../../middlewares/authMiddleware");
   
router.use(authenticate,authorize("vendor"));

router.post("/",  createEngineer);
router.get("/", getAllEngineers);
router.get("/get-stats/:engineerId", getEngineerLeadStats);
router.get("/get-leads/:engineerId", getAllLeadsOfEngineer);
router.get("/:id",  getEngineerById);
router.put("/:id",  updateEngineer);
router.delete("/:id",  deleteEngineer);
router.patch("/toggle-status/:id",  toggleStatus);

module.exports = router;