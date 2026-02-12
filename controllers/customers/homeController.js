const Product = require("../../models/productModel");

// CATEGORY WISE + FEATURED + SEARCH
exports.getProducts = async (req, res) => {
  try {
    const {
      category,
      featured,
      search,
      minPrice,
      maxPrice,
      sort = "latest",
    } = req.query;

    let filter = {
      status: "approved", // only approved products
    };

    // 🔹 Category filter (Water Purifier, RO Plant etc.)
    if (category) {
      filter.category = category;
    }

    // 🔹 Featured filter
    if (featured === "true") {
      filter.isFeatured = true;
    }

    // 🔹 Search (name + description)
    if (search) {
      filter.$text = { $search: search };
    }

    // 🔹 Price filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    // 🔹 Sorting
    let sortQuery = {};
    if (sort === "price_low") sortQuery.price = 1;
    else if (sort === "price_high") sortQuery.price = -1;
    else if (sort === "rating") sortQuery.rating = -1;
    else sortQuery.createdAt = -1; // latest

    const products = await Product.find(filter)
      .sort(sortQuery)
      .select("-__v");

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getFeaturedByCategory = async (req, res) => {
    try {
      const products = await Product.aggregate([
        {
          $match: {
            isFeatured: true,
            status: "active",
          },
        },
        {
          $sort: { createdAt: -1 }, // latest first
        },
        {
          $group: {
            _id: "$category",        // group by category
            product: { $first: "$$ROOT" }, // take first product of each category
          },
        },
        {
          $replaceRoot: { newRoot: "$product" },
        },
        {
          $project: {
            __v: 0,
          },
        },
      ]);
  
      res.status(200).json({
        success: true,
        count: products.length,
        products,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
