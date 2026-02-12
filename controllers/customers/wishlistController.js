const Wishlist = require("../../models/wishlistModel");

/**
 * @desc    Add a product to customer's wishlist
 * @route   POST /api/customer/wishlist/add
 * @access  Customer (Protected)
 */
exports.addToWishlist = async (req, res) => {
  try {
    // Logged-in customer ID from JWT
    const customerId = req.user.id;

    // Product selected by user
    const { productId } = req.body;

    // Check if product already exists in wishlist
    const exists = await Wishlist.findOne({ customerId, productId });

    if (exists) {
      return res.status(200).json({
        success: true,
        message: "Product is already in your wishlist",
      });
    }

    // Add new wishlist entry
    await Wishlist.create({ customerId, productId });

    res.json({
      success: true,
      message: "Product added to wishlist successfully",
    });
  } catch (error) {
    console.error("Wishlist Add Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


/**
 * @desc    Remove a product from customer's wishlist
 * @route   POST /api/customer/wishlist/remove
 * @access  Customer (Protected)
 */
exports.removeFromWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { productId } = req.body;

    // Delete the matching wishlist record
    await Wishlist.deleteOne({ customerId, productId });

    res.json({
      success: true,
      message: "Product removed from wishlist",
    });
  } catch (error) {
    console.error("Wishlist Remove Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


/**
 * @desc    Get all wishlist items for the logged-in customer
 * @route   GET /api/customer/wishlist
 * @access  Customer (Protected)
 */
exports.getWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;

    // Fetch wishlist products and populate complete product details
    const items = await Wishlist.find({ customerId }).populate("productId");

    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error("Wishlist Fetch Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
