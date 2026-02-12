const express = require("express");
const router = express.Router();
const {
  create,
  getAll,
  update,
  deleteStatus,
} = require("../../controllers/admins/serviceCategoryController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

router.post("/create", authenticate, authorize("admin"), create);
router.get("/viewall", authenticate, authorize("admin"), getAll);
router.put("/update/:id", authenticate, authorize("admin"), update);
router.delete("/delete/:id", authenticate, authorize("admin"), deleteStatus);

module.exports = router;
