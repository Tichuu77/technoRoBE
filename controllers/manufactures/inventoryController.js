
const Manufacturer = require("../../models/Manufacturer");
const Product = require("../../models/productModel");
exports.getAllInventory = async (req, res) => {
    try {
        const manufacturerId = req.user.id;

        const products = await Product.find({ addedBy: manufacturerId })
            .select("name brand category stock price images createdAt");

        return res.status(200).json({
            success: true,
            message: "Inventory fetched successfully",
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Error fetching inventory:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

exports.addStock = async (req, res) => {
    try {
        const { stock } = req.body;

        if (stock === undefined || stock === null) {
            return res.status(400).json({
                success: false,
                message: "Stock value is required"
            });
        }

        const product = await Product.findById(req.params.productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        product.stock = stock;
        await product.save({validateBeforeSave:false});

        return res.status(200).json({
            success: true,
            message: "Stock updated successfully",
            stock: product.stock
        });

    } catch (error) {
        console.error("Error adding stock:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};


exports.getLowStockProducts = async (req, res) => {
    try {
        const manufacturerId = req.user.id;
        const threshold = Number(req.query.threshold) || 10;  // default low stock limit = 10

        // Check vendor exists
        const vendor = await Manufacturer.findById(manufacturerId);
        if (!vendor) {
            return res.status(404).json({
                success: false,
                message: "Vendor not found"
            });
        }

        // Find products with stock below threshold
        const lowStockProducts = await Product.find({
            addedBy: manufacturerId,
            stock: { $lt: threshold }
        });

        return res.status(200).json({
            success: true,
            message: "Low stock products fetched",
            threshold,
            count: lowStockProducts.length,
            products: lowStockProducts
        });

    } catch (error) {
        console.error("Error fetching low stock products:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};