
const Customer = require("../../models/customerModel");


exports.getCustomers = async (req, res) => {
    try {
        const {
            status,
            gender,
            city,
            state,
            search,
            isVerified,
            page,
            limit,
            sortBy,
            sortOrder,
        } = req.query;

        const query = {};

        if (status) query.status = status;
        if (gender) query.gender = gender;
        if (city) query["address.city"] = new RegExp(city, "i");
        if (state) query["address.state"] = new RegExp(state, "i");
        if (isVerified !== undefined) query.isVerified = isVerified;

        if (search) {
            query.$or = [
                { name: new RegExp(search, "i") },
                { email: new RegExp(search, "i") },
                { phone: new RegExp(search, "i") },
            ];
        }

        const sort = {};
        sort[sortBy] = sortOrder === "asc" ? 1 : -1;

        const skip = (page - 1) * limit;

        const [customers, total] = await Promise.all([
            Customer.find(query)
                .populate("AMCServices", "name description")
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Customer.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            data: customers,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit),
                limit,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching customers",
            error: error.message,
        });
    }
};
exports.getCustomer = async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id).populate(
            "services",
            "name description price"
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
exports.deleteCustomer = async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        // Delete profile image if exists
        if (customer.profileImage) {
            deleteImage(customer.profileImage);
        }

        res.status(200).json({
            success: true,
            message: "Customer deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error deleting customer",
            error: error.message,
        });
    }
};



// Block Customer
exports.blockCustomer = async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        await customer.blockCustomer();

        res.status(200).json({
            success: true,
            message: "Customer blocked successfully",
            data: customer,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error blocking customer",
            error: error.message,
        });
    }
};

// Activate Customer
exports.activateCustomer = async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        await customer.activateCustomer();

        res.status(200).json({
            success: true,
            message: "Customer activated successfully",
            data: customer,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error activating customer",
            error: error.message,
        });
    }
};

// Get Active Customers
exports.getActiveCustomers = async (req, res) => {
    try {
        const customers = await Customer.findActive().populate(
            "services",
            "name description"
        );

        res.status(200).json({
            success: true,
            data: customers,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching active customers",
            error: error.message,
        });
    }
};

// Get Customers by City
exports.getCustomersByCity = async (req, res) => {
    try {
        const { city } = req.params;
        const customers = await Customer.findByCity(city).populate(
            "services",
            "name description"
        );

        res.status(200).json({
            success: true,
            data: customers,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching customers by city",
            error: error.message,
        });
    }
};

// Get Customer Statistics
exports.getCustomerStats = async (req, res) => {
    try {
        const stats = await Customer.aggregate([
            {
                $group: {
                    _id: null,
                    totalCustomers: { $sum: 1 },
                    activeCustomers: {
                        $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
                    },
                    blockedCustomers: {
                        $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] },
                    },
                    verifiedCustomers: {
                        $sum: { $cond: ["$isVerified", 1, 0] },
                    },
                    totalRevenue: { $sum: "$totalSpent" },
                    averageSpent: { $avg: "$totalSpent" },
                },
            },
        ]);

        const genderStats = await Customer.aggregate([
            {
                $group: {
                    _id: "$gender",
                    count: { $sum: 1 },
                },
            },
        ]);

        const cityStats = await Customer.aggregate([
            {
                $group: {
                    _id: "$address.city",
                    count: { $sum: 1 },
                },
            },
            { $sort: { count: -1 } },
            { $limit: 10 },
        ]);

        res.status(200).json({
            success: true,
            data: {
                overall: stats[0] || {},
                byGender: genderStats,
                topCities: cityStats,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching customer statistics",
            error: error.message,
        });
    }
};
