const Customer = require("../../models/customerModel");
const { login } = require("../../validations/customerValidation");
const uploadToCloudinary = require("../../utils/cloudinary");
const { generateToken } = require("../../middlewares/authMiddleware");
const mongoose = require("mongoose");

const NewServiceModel = require("../../models/newServiceModel");
const ServiceCategory = require("../../models/serviceCategoryModel");
const AMCService = require("../../models/amcPlanModel");

const Service = require("../../models/serviceModel");
const Product = require("../../models/productModel");
const Order = require("../../models/orderModel");

// Create Customer
exports.createCustomer = async (req, res) => {
  try {
    const customerData = { ...req.body };

    if (req.file) {
      const upload = await uploadToCloudinary(
        req.file.path,
        req.file.originalname,
      );
      const picture = upload?.secure_url || upload?.url;
      customerData.profileImage = picture;
    }

    const customer = new Customer(customerData);
    await customer.save();

    res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error creating customer",
      error: error.message,
    });
  }
};

// Get All Customers with Filters

// Get Single Customer

exports.getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user.id).populate(
      "AMCServices",
      "name description price",
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching customer",
      error: error.message,
    });
  }
};

// Update Customer
exports.updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user.id);

    if (!customer) {
      // if (req.file) deleteImage(req.file.path);
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Handle profile image update
    if (req.file) {
      if (req.file) {
        const upload = await uploadToCloudinary(
          req.file.path,
          req.file.originalname,
        );
        const picture = upload?.secure_url || upload?.url;
        customer.profileImage = picture;
      }
    }

    Object.assign(customer, req.body);
    await customer.save();

    res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    // if (req.file) deleteImage(req.file.path);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error updating customer",
      error: error.message,
    });
  }
};

// Delete Customer

exports.getAllServices = async (req, res) => {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      search,
      page = 1,
      limit = 10,
      sort, // low-high | high-low | latest | popular
    } = req.query;

    const query = {};

    // Filter by category
    if (category) query.category = category;

    // Price filter (convert string -> number)
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Search filter (name + description)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // ---------------------------------------
    // 🔥 Sorting
    // ---------------------------------------
    let sortQuery = {};

    switch (sort) {
      case "low-high":
        sortQuery = { price: 1 };
        break;

      case "high-low":
        sortQuery = { price: -1 };
        break;

      case "latest":
        sortQuery = { createdAt: -1 };
        break;

      case "popular":
        sortQuery = { createdAt: -1 }; // You can modify when popularity logic is added
        break;

      default:
        sortQuery = { createdAt: -1 }; // default: latest
    }

    const skip = (page - 1) * limit;

    // Query + Pagination
    const [services, total] = await Promise.all([
      Service.find(query).sort(sortQuery).skip(skip).limit(Number(limit)),

      Service.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: services,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching services:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching services",
      error: error.message,
    });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      isFeatured,
      search,
      page = 1,
      limit = 10,
      sort, // 👈 NEW: sort=low-high | high-low | latest | popular
    } = req.query;

    const query = {};

    // Show only approved or active products
    query.status = { $in: ["approved", "active"] };

    if (category) query.category = category;
    if (brand) query.brand = brand;
    if (isFeatured !== undefined) query.isFeatured = isFeatured === "true";

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Text search
    if (search) query.$text = { $search: search };

    // ------------------------------------------------------------------
    // 🔥 SORTING LOGIC
    // ------------------------------------------------------------------
    let sortQuery = {};

    switch (sort) {
      case "low-high":
        sortQuery = { price: 1 };
        break;

      case "high-low":
        sortQuery = { price: -1 };
        break;

      case "latest":
        sortQuery = { createdAt: -1 };
        break;

      case "popular":
        sortQuery = { rating: -1, reviews: -1 }; // 👈 Most rated + most reviewed
        break;

      default:
        sortQuery = { createdAt: -1 }; // default = latest
        break;
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .sort(sortQuery)
        .skip(skip)
        .limit(Number(limit))
        .populate("addedBy", "name email companyName"),

      Product.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products",
      error: error.message,
    });
  }
};

exports.getMostSellingProducts = async (req, res) => {
  try {
    // Aggregation pipeline for most-selling products
    const mostSelling = await Order.aggregate([
      { $unwind: "$items" }, // Flatten items array
      {
        $group: {
          _id: "$items.productId",
          totalSold: { $sum: "$items.quantity" },
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      { $sort: { totalSold: -1 } }, // highest sold first
      { $limit: 10 }, // return top 10
      {
        $project: {
          _id: 0,
          productId: "$product._id",
          name: "$product.name",
          brand: "$product.brand",
          category: "$product.category",
          price: "$product.price",
          images: "$product.images",
          totalSold: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: mostSelling,
    });
  } catch (error) {
    console.error("Most selling product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch most selling products",
      error: error.message,
    });
  }
};

exports.getProductsGroupedByCategory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10, // Number of categories per page
      productsPerCategory = 10, // Number of products to show per category
    } = req.query;

    const status = ["approved", "active"]; // Multiple status filter
    // const skip = (page - 1) * limit;

    // First, get total count of categories
    const totalCategories = await Product.aggregate([
      { $match: { status: { $in: status } } },
      { $group: { _id: "$category" } },
      { $count: "total" },
    ]);

    const totalCount =
      totalCategories.length > 0 ? totalCategories[0].total : 0;

    // Aggregate products by category with pagination
    const groupedProducts = await Product.aggregate([
      // Filter by status
      { $match: { status: { $in: status } } },

      // Sort by category and creation date
      { $sort: { category: 1, createdAt: -1 } },

      // Group by category
      {
        $group: {
          _id: "$category",
          allProducts: {
            $push: {
              _id: "$_id",
              name: "$name",
              brand: "$brand",
              price: "$price",
              discountPercent: "$discountPercent",
              images: "$images",
              stock: "$stock",
              rating: "$rating",
              reviews: "$reviews",
              color: "$color",
              material: "$material",
              warrantyPeriod: "$warrantyPeriod",
              slug: "$slug",
              isFeatured: "$isFeatured",
              status: "$status",
              description: "$description",
              createdAt: "$createdAt",
            },
          },
          totalProducts: { $sum: 1 },
          averagePrice: { $avg: "$price" },
          totalStock: { $sum: "$stock" },
        },
      },

      // Sort categories alphabetically
      { $sort: { _id: 1 } },

      // Paginate categories
      //   { $skip: skip },
      //   { $limit: Number(limit) },

      // Limit products per category and format output
      {
        $project: {
          _id: 0,
          category: "$_id",
          products: { $slice: ["$allProducts", Number(productsPerCategory)] },
          totalProducts: 1,
          averagePrice: { $round: ["$averagePrice", 2] },
          totalStock: 1,
          hasMore: {
            $gt: [{ $size: "$allProducts" }, Number(productsPerCategory)],
          },
        },
      },
    ]);

    // Calculate discounted prices for each product
    const formattedData = groupedProducts.map((category) => ({
      ...category,
      products: category.products.map((product) => ({
        ...product,
        discountedPrice:
          product.discountPercent > 0
            ? Math.round(
                product.price - (product.price * product.discountPercent) / 100,
              )
            : product.price,
        stockStatus:
          product.stock === 0
            ? "Out of Stock"
            : product.stock < 10
              ? "Low Stock"
              : "In Stock",
      })),
    }));

    res.status(200).json({
      success: true,
      data: formattedData,
      pagination: {
        currentPage: Number(page),
        categoriesPerPage: Number(limit),
        productsPerCategory: Number(productsPerCategory),
        totalCategories: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page * limit < totalCount,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching grouped products:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products grouped by category",
      error: error.message,
    });
  }
};
exports.getServicesByCategoryPaginated = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const categories = [
      "Service",
      "AMC",
      "Repairing",
      "Installation",
      "Uninstallation",
      "System-checkup",
      "Water-quality-testing",
      "RO-InternalParts-repairing",
    ];

    const groupedResults = [];

    for (let category of categories) {
      const total = await Service.countDocuments({ category });

      const services = await Service.find({ category })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      groupedResults.push({
        category,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        services,
      });
    }

    res.status(200).json({
      success: true,
      data: groupedResults,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching grouped services with pagination",
      error: error.message,
    });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate({
      path: "addedBy",
      select: "name email phone companyName address", // customize fields
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching product",
      error: error.message,
    });
  }
};
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching service",
      error: error.message,
    });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const customerId = req.user.id;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // 🔒 Soft delete
    customer.isDeleted = true;
    customer.status = "inactive";
    customer.deletedAt = new Date();

    // Optional cleanup
    customer.otp = null;
    customer.otpExpires = null;
    customer.carts = [];

    await customer.save();

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Delete Account Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.getNewService = async (req, res) => {
  try {
    // Adding Paging
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Sorting by latest, low-high, high-low, popular
    const sort = req.query.sort || "latest";
    let sortOption = {};

    if (sort === "price_asc") {
      sortOption = { price: 1 }; // Low → High
    } else if (sort === "price_desc") {
      sortOption = { price: -1 }; // High → Low
    } else if (sort === "latest") {
      sortOption = { createdAt: -1 }; // Latest
    } else {
      // sortOption = { createdAt: -1 };   // Popular
    }

    // 3️⃣ Count
    const totalServices = await NewServiceModel.countDocuments({
      isDeleted: false,
    });

    // 4️⃣ Query
    const services = await NewServiceModel.find({ isDeleted: false })
      .populate("category", "name")
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    if (services.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No services found",
        data: [],
      });
    }

    // 5️⃣ Format response
    const formattedServices = services.map((service) => {
      const originalPrice = service.price;
      const discountPercent = service.discount || 0;

      const discountAmount = (originalPrice * discountPercent) / 100;
      const finalPrice = originalPrice - discountAmount;

      return {
        name: service.name,
        category: service.category?.name,
        description: service.description,
        images: service.images,
        rating: 5, //by default set
        price: originalPrice,
        discountPercent,
        discountAmount,
        finalPrice,
      };
    });

    // 6️⃣ Response
    return res.status(200).json({
      success: true,
      message: "View all services successfully",
      data: formattedServices,
      pagination: {
        totalServices,
        totalPages: Math.ceil(totalServices / limit),
        currentPage: page,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Service Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.getByIdService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }
    const service = await NewServiceModel.findOne({
      _id: id,
      isDeleted: false,
    }).populate("category");

    if (!service) {
      return res.status(403).json({
        status: false,
        message: "Service not found",
      });
    }
    const originalPrice = service.price;
    const discountPercent = service.discount || 0;

    const discountAmount = (originalPrice * discountPercent) / 100;
    const finalPrice = originalPrice - discountAmount;

    return res.status(200).json({
      success: true,
      message: "View Service by Id",
      data: {
        name: service.name,
        category: service.category?.name,
        description: service.description,
        images: service.images,
        rating: 5, //by default set
        price: service.price,
        discount: service.discount,
        finalPrice,
      },
    });
  } catch (error) {
    console.error("Get Service Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.ViewAllServiceByServiceCategory = async (req, res) => {
  try {
    // 📌 Category pagination
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 5; // categories per page
    let skip = (page - 1) * limit;

    const data = await ServiceCategory.aggregate([
      // 1️⃣ Only non-deleted categories
      {
        $match: { isDelete: false },
      },

      // 2️⃣ Pagination for categories
      { $skip: skip },
      { $limit: limit },

      // 3️⃣ Lookup services
      {
        $lookup: {
          from: "newservices",
          let: { categoryId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$category", "$$categoryId"] },
                    { $eq: ["$isDeleted", false] },
                  ],
                },
              },
            },
            { $sort: { createdAt: -1 } }, // latest services first
            { $limit: 4 }, // 🔥 maximum 4 services per category
          ],
          as: "services",
        },
      },

      // 4️⃣ Count services
      {
        $addFields: {
          count: { $size: "$services" },
        },
      },

      // 5️⃣ Clean response
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          name: 1,
          count: 1,
          services: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.ViewAllAMCService = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const sort = req.query.sort || "latest";

    let sortOption = {};

    if (sort === "price_asc") {
      sortOption = { price: 1 }; //Low-Hign
    } else if (sort === "price_desc") {
      sortOption = { price: -1 }; //Hign-Low
    } else if (sort === "latest") {
      sortOption = { createdAt: -1 }; // Latest
    } else {
      // popular
    }

    const totalServices = await AMCService.countDocuments({
      isDeleted: false,
    });

    const amcservice = await AMCService.find({ isDeleted: false })
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    if (amcservice.length === 0) {
      return res.status(200).json({
        status: true,
        messagge: "Not AMC service is found",
        data: [],
      });
    }

    const formattedAMCServices = amcservice.map((service) => {
      const actualPirce = service.price;
      const discount = service.discount;
      const discountPrice = (actualPirce * discount) / 100;
      const finalPrice = actualPirce - discountPrice;
      // console.log(actualPirce," ",discount," ",discountPrice," ",finalPrice);

      return {
        name: service.name,
        price: service.price,
        duration: service.duration,
        discount: service.discount,
        description: service.description,
        features: service.features,
        images: service.images,
        finalPrice,
      };
    });

    return res.status(200).json({
      success: true,
      message: "AMC service fetch successful",
      data: formattedAMCServices,
      pagination: {
        totalServices,
        totalPages: Math.ceil(totalServices / limit),
        currentPage: page,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Service Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.viewByIdAMCService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID format",
      });
    }

    const findAMCService = await AMCService.findById(id);

    if (!findAMCService || findAMCService.isDeleted === true) {
      return res.status(404).json({
        success: false,
        message: "AMC service not found",
      });
    }

    if (!findAMCService) {
      return res.status(404).json({
        status: false,
        message: "AMC service not found",
      });
    }

    const originalPrice = findAMCService.price;
    const discountPercent = findAMCService.discount || 0;

    const discountAmount = (originalPrice * discountPercent) / 100;
    const finalPrice = originalPrice - discountAmount;

    return res.status(200).json({
      success: true,
      message: "AMC Service fetch succesfully",
      data: {
        name: findAMCService.name,
        description: findAMCService.description,
        images: findAMCService.images,
        rating: 5, //by default set
        price: findAMCService.price,
        discount: findAMCService.discount,
        finalPrice,
      },
    });
  } catch (error) {
    console.error("Get Service Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
