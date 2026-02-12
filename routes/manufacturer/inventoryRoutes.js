const express = require("express");
const { addStock, getLowStockProducts,getAllInventory } = require("../../controllers/manufactures/inventoryController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");
const   router = express.Router();

router.use(authenticate,authorize("manufacturer"));
router.get("/all", getAllInventory);

router.post("/add-stock/:productId",addStock)
router.get("/low-stock",getLowStockProducts)

module.exports = router;