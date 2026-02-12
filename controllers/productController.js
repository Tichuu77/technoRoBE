const Product = require("../models/productModel");
const uploadToCloudinary = require("../utils/cloudinary");

// Create Product
exports.createProduct = async (req, res) => {
    try {


        let images = [];

        if (req.files && req.files.images && req.files.images.length > 0) {
            for (let file of req.files.images) {
                const upload = await uploadToCloudinary(file.path, file.originalname);
                const picture = upload?.secure_url || upload?.url;
                images.push(picture);
            }
        }

        req.body.images = images
        req.body.addedBy = req.user.id

        if (req.user.role == "admin") {
            req.body.addedByModel = "Admin"
            req.body.status = "active"
        }

        if (req.user.role == "vendor") {
            req.body.addedByModel = "Vendor"
        }
        if (req.user.role == "manufacturer") {
            req.body.addedByModel = "Manufacturer"
        }
        const product = new Product(req.body);
        await product.save();

        res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: product,
        });
    } catch (error) {
        if (error.code === 11000) {
            console.log(error)
            return res.status(400).json({
                success: false,
                message: "Product with this name already exists",
            });
        }

        res.status(500).json({
            success: false,
            message: "Error creating product",
            error: error.message,
        });
    }
};

// Get All Products with Filters 
exports.getProducts = async (req, res) => {
    try {
        const {
            category,
            brand,
            minPrice,
            maxPrice,
            status,
            isFeatured,
            search,
            page = 1,
            limit = 10,
            sortBy = "createdAt",
            sortOrder = "desc",
            addedBy,
            addedByModel, // ✅ Added here
        } = req.query;

        const query = {};

        if (category) query.category = category;
        if (brand) query.brand = brand;
        if (status) query.status = status;
        if (isFeatured !== undefined) query.isFeatured = isFeatured;
        
        if (addedBy && addedByModel) {
            query.addedBy = addedBy;
            query.addedByModel = addedByModel
        }

        if (req.user.role === "vendor") {
            query.addedBy = req.user.id;
            query.addedByModel = "Vendor";
        }
        if (req.user.role === "manufacturer") {
            query.addedBy = req.user.id;
            query.addedByModel = "Manufacturer";
        }
        if (req.user.role === "customer") {
            status = "active"
        }

        // ✅ Price range
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        // ✅ Full-text search
        if (search) {
            query.$text = { $search: search };
        }

        const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            Product.find(query)
                .sort(sort)
                .skip(skip)
                .limit(Number(limit))
                .populate("addedBy", "name email companyName"), // works with dynamic refPath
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



// Get Single Product
exports.getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate({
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



// Update Product
exports.updateProduct = async (req, res) => {
    try {
     
        console.log("RAW:", req.body.existingImgUrls);
        console.log("RAW:", req.body.existingImgUrls);
console.log("BODY:", req.body);
        
        let existingImgUrls = [];
        if (req.body.existingImgUrls) {
            try {
                if (typeof req.body.existingImgUrls === "string") {
                    existingImgUrls = JSON.parse(req.body.existingImgUrls);
                } else if (Array.isArray(req.body.existingImgUrls)) {
                    existingImgUrls = req.body.existingImgUrls;
                }
            } catch (err) {
                console.error("Invalid exstingImgUrls format:", err.message);
                existingImgUrls = [];
            }
        }

        // Normalize files (can be single object or array)
        let galleryFiles = [];
        if (req.files && req.files.images) {
            galleryFiles = Array.isArray(req.files.images)
                ? req.files.images
                : [req.files.images];
        }

        // Upload new images if present
        const uploadedUrls = [];
        for (const file of galleryFiles) {
            const uploaded = await uploadToCloudinary(file.path);
            uploadedUrls.push(uploaded.url);
        }


        const updatedImgUrls = [...existingImgUrls, ...uploadedUrls];

        // req.body.images = updatedImgUrls
        if (uploadedUrls.length > 0 || existingImgUrls.length > 0) {
            req.body.images = updatedImgUrls;
        } else {
            delete req.body.images; // don't overwrite with empty
        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                // runValidators: true,
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: product,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Product with this name already exists",
            });
        }

        res.status(500).json({
            success: false,
            message: "Error updating product",
            error: error.message,
        });
    }
};

// Delete Product
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error deleting product",
            error: error.message,
        });
    }
};

// Get Featured Products
exports.getFeaturedProducts = async (req, res) => {
    try {
        const products = await Product.findFeatured();

        res.status(200).json({
            success: true,
            data: products,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching featured products",
            error: error.message,
        });
    }
};

// Get Products by Category
exports.getProductsByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const products = await Product.findByCategory(category);

        res.status(200).json({
            success: true,
            data: products,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching products by category",
            error: error.message,
        });
    }
};

exports.acceptRejectProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { action } = req.body;

        // ✅ Validate action type
        if (!["accept", "reject"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid action. Must be either 'accept' or 'reject'.",
            });
        }

        // ✅ Find the product
        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        // ✅ Update product status and optionally remarks
        product.status = action === "accept" ? "approved" : "rejected";


        await product.save();

        res.status(200).json({
            success: true,
            message: `Product has been ${action === "accept" ? "approved" : "rejected"} successfully.`,
            data: product,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error processing product action.",
            error: error.message,
        });
    }
};
