const Vendor = require("../../models/vendorModel");
const Product = require("../../models/productModel");
const InventoryRequest = require("../../models/inventoryRequestModel")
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
        const vendorId = req.user.id;
        const threshold = Number(req.query.threshold) || 10;  // default low stock limit = 10

        // Check vendor exists
        const vendor = await Vendor.findById(vendorId);
        if (!vendor) {
            return res.status(404).json({
                success: false,
                message: "Vendor not found"
            });
        }

        // Find products with stock below threshold
        const lowStockProducts = await Product.find({
            addedBy: vendorId,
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


exports.getRequests = async (req, res) => {
    try {
        const {
            status,
            engineer,
            item,
            priority,
            startDate,
            endDate,
            page = 1, // Default to page 1
            limit = 10, // Default limit
            sortBy = 'createdAt', // Default sort field
            sortOrder = 'desc', // Default sort order
        } = req.query;

        const query = {};

        const vendor = req.user.id;

        if (status) query.status = status;
        if (engineer) query.engineer = engineer;
        if (vendor) query.vendor = vendor;
        if (item) query.item = item;
        if (priority) query.priority = priority;

        if (startDate || endDate) {
            query.requestDate = {};
            if (startDate) query.requestDate.$gte = new Date(startDate);
            if (endDate) query.requestDate.$lte = new Date(endDate);
        }

        // Parse and validate pagination parameters
        const pageNum = Math.max(1, parseInt(page) || 1); // Ensure page is at least 1
        const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10)); // Limit between 1-100
        const skip = (pageNum - 1) * limitNum;

        // Build sort object
        const sort = {};
        const validSortFields = ['requestDate', 'createdAt', 'priority', 'status'];
        const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
        sort[sortField] = sortOrder === "asc" ? 1 : -1;

        const [requests, total] = await Promise.all([
            InventoryRequest.find(query)
                .populate("engineer", "name phone email")
                .populate("vendor", "name phone email businessName")
                .populate("item", "name brand category price stock images")
                .populate("approvedBy", "name email")
                .sort(sort)
                .skip(skip)
                .limit(limitNum)
                .lean(), // Add lean() for better performance
            InventoryRequest.countDocuments(query),
        ]);

        const totalPages = Math.ceil(total / limitNum);

        res.status(200).json({
            success: true,
            data: requests,
            pagination: {
                total,
                currentPage: pageNum,
                totalPages,
                limit: limitNum,
                hasNextPage: pageNum < totalPages,
                hasPrevPage: pageNum > 1,
            },
        });
    } catch (error) {
        console.error("Error fetching inventory requests:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching inventory requests",
            error: error.message,
        });
    }
};


// Approve Request
exports.approveRequest = async (req, res) => {
    try {
        const { quantityApproved, remarks } = req.body;
        const approvedBy = req.user?.id  // Assuming auth middleware

        const request = await InventoryRequest.findById(req.params.id);
        console.log(request, "rew")
        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Request not found",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Cannot approve request with status: ${request.status}`,
            });
        }

        if (quantityApproved > request.quantityRequested) {
            return res.status(400).json({
                success: false,
                message: "Approved quantity cannot exceed requested quantity",
            });
        }

        // Check stock availability
        const product = await Product.findById(request.item);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        if (product.stock < quantityApproved) {
            return res.status(400).json({
                success: false,
                message: `Insufficient stock. Available: ${product.stock}, Approved: ${quantityApproved}`,
            });
        }

        await request.approve(approvedBy, quantityApproved, remarks);

        const populatedRequest = await InventoryRequest.findById(request._id)
            .populate("engineer", "name phone email")
            .populate("vendor", "name phone email businessName")
            .populate("item", "name brand category price stock")
            .populate("approvedBy", "name email");

        res.status(200).json({
            success: true,
            message: "Request approved successfully",
            data: populatedRequest,
        });
    } catch (error) {
        console.log(error, "")
        res.status(500).json({
            success: false,
            message: "Error approving request",
            error: error.message,
        });
    }
};

// Reject Request
exports.rejectRequest = async (req, res) => {
    try {
        const { remarks } = req.body;
        const approvedBy = req.user?.id || req.body.approvedBy;

        const request = await InventoryRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Request not found",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Cannot reject request with status: ${request.status}`,
            });
        }

        await request.reject(approvedBy, remarks);

        const populatedRequest = await InventoryRequest.findById(request._id)
            .populate("engineer", "name phone email")
            .populate("vendor", "name phone email businessName")
            .populate("item", "name brand category price stock")
            .populate("approvedBy", "name email");

        res.status(200).json({
            success: true,
            message: "Request rejected successfully",
            data: populatedRequest,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error rejecting request",
            error: error.message,
        });
    }
};

// Issue Items
exports.issueRequest = async (req, res) => {
    try {
        const { remarks } = req.body;

        const request = await InventoryRequest.findById(req.params.id).populate("item");

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Request not found",
            });
        }

        if (request.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Only approved requests can be issued",
            });
        }

        // Check stock availability
        const product = await Product.findById(request.item._id);
        if (product.stock < request.quantityApproved) {
            return res.status(400).json({
                success: false,
                message: `Insufficient stock. Available: ${product.stock}, Required: ${request.quantityApproved}`,
            });
        }

        // Deduct stock
        product.stock -= request.quantityApproved;
        await product.save();

        await request.issue(remarks);

        const populatedRequest = await InventoryRequest.findById(request._id)
            .populate("engineer", "name phone email")
            .populate("vendor", "name phone email businessName")
            .populate("item", "name brand category price stock")
            .populate("approvedBy", "name email");

        res.status(200).json({
            success: true,
            message: "Items issued successfully",
            data: populatedRequest,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error issuing items",
            error: error.message,
        });
    }
};



exports.getVendorStockSummary = async (req, res) => {
    try {
        const vendorId = req.user.id;
        const {
            startDate,
            endDate,
            search,
            page = 1,
            limit = 10,
            category,
            brand
        } = req.query;

        // 1️⃣ Build product query
        const productQuery = { 
            addedBy: vendorId,
            status: "approved"
        };

        // Add search filter
        if (search) {
            productQuery.$or = [
                { name: { $regex: search, $options: "i" } },
                { brand: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } }
            ];
        }

        // Add category filter
        if (category) {
            productQuery.category = category;
        }

        // Add brand filter
        if (brand) {
            productQuery.brand = brand;
        }

        // Fetch all vendor products with filters
        const products = await Product.find(productQuery);

        if (!products.length) {
            return res.status(404).json({
                success: false,
                message: "No approved products found for this vendor",
            });
        }

        const productIds = products.map((p) => p._id);

        // 2️⃣ Build inventory request query with date filter
        const requestQuery = {
            item: { $in: productIds },
            status: { $in: ["approved", "issued"] }
        };

        // Add date range filter
        if (startDate || endDate) {
            requestQuery.approvedDate = {};
            if (startDate) {
                requestQuery.approvedDate.$gte = new Date(startDate);
            }
            if (endDate) {
                const endDateTime = new Date(endDate);
                endDateTime.setHours(23, 59, 59, 999); // End of day
                requestQuery.approvedDate.$lte = endDateTime;
            }
        }

        // Fetch all inventory requests with date filter
        const requests = await InventoryRequest.find(requestQuery)
            .populate("engineer", "name phone email")
            .lean();

        // 3️⃣ Create product stats map
        const productStats = {};

        products.forEach((p) => {
            productStats[p._id.toString()] = {
                productId: p._id,
                name: p.name,
                brand: p.brand,
                category: p.category,
                currentStock: p.stock,
                totalIssued: 0,
                totalUsed: 0,
                receivedTo: null,      // 👈 ADD DEFAULT
                lastUpdated: null,  
                approvedNotIssued: 0,
                requests: [] // Store individual requests for this product
            };
        });

        // 4️⃣ Process each request
        requests.forEach((req) => {
            const pid = req.item.toString();
            if (!productStats[pid]) return;

            const qty = req.quantityApproved || 0;

             // Add "Received To" (Engineer Name)
            if (req.engineer?.name) {
                productStats[pid].receivedTo = req.engineer.name;
            }

             // Add "Last Updated"
            const lastUpdated = req.issueDate || req.approvedDate;
            if (!productStats[pid].lastUpdated || (lastUpdated > productStats[pid].lastUpdated)) {
             productStats[pid].lastUpdated = lastUpdated;
            }

            // Add request details
            productStats[pid].requests.push({
                requestId: req._id,
                engineerName: req.engineer?.name || null,
                engineer: req.engineer,
                quantity: qty,
                status: req.status,
                approvedDate: req.approvedDate,
                issueDate: req.issueDate,
                lastUpdated: lastUpdated,
                reason: req.reason
            });

            // Total issued (approved requests)
            productStats[pid].totalIssued += qty;

            // Used items (issued status means actually given to engineer)
            if (req.status === "issued") {
                productStats[pid].totalUsed += qty;
            }

            // Approved but not yet issued
            if (req.status === "approved") {
                productStats[pid].approvedNotIssued += qty;
            }
        });

        // 5️⃣ Convert to array and apply pagination
        let productsArray = Object.values(productStats);

        // Total count before pagination
        const totalCount = productsArray.length;

        // Apply pagination
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        productsArray = productsArray.slice(skip, skip + limitNum);

        // 6️⃣ Calculate overall summaries
        const summary = {
            totalProducts: products.length,
            filteredProducts: totalCount,
            totalCurrentStock: 0,
            totalIssued: 0,
            totalUsed: 0,
            totalApprovedNotIssued: 0,
        };

        // Calculate totals from all products (not just paginated)
        Object.values(productStats).forEach((p) => {
            summary.totalCurrentStock += p.currentStock;
            summary.totalIssued += p.totalIssued;
            summary.totalUsed += p.totalUsed;
            summary.totalApprovedNotIssued += p.approvedNotIssued;
        });

        return res.status(200).json({
            success: true,
            message: "Vendor stock summary fetched successfully",
            data: {
                summary,
                products: productsArray,
            },
            pagination: {
                totalPages: Math.ceil(totalCount / limitNum),
                currentPage: pageNum,
                totalProducts: totalCount,
                limit: limitNum,
                hasNextPage: pageNum < Math.ceil(totalCount / limitNum),
                hasPrevPage: pageNum > 1
            },
            filters: {
                startDate: startDate || null,
                endDate: endDate || null,
                search: search || null,
                category: category || null,
                brand: brand || null
            }
        });

    } catch (error) {
        console.error("Error fetching vendor stock summary:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};