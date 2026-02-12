const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

const {addToWishlist,
        removeFromWishlist,
        getWishlist
} = require("../../controllers/customers/wishlistController");

// Add to wishlist
router.post(
  "/add",
  authenticate,
  authorize("customer"),
  addToWishlist
);

// Remove
router.post(
  "/remove",
  authenticate,
  authorize("customer"),
  removeFromWishlist
);

// Get all wishlist items
router.get(
  "/",
  authenticate,
  authorize("customer"),
  getWishlist
);

module.exports = router;
