const InventoryRequest = require("../../models/inventoryRequestModel");
const Product = require("../../models/productModel");
const ServiceEngineer = require("../../models/serviceEngineerModel");
const Vendor = require("../../models/vendorModel");
const NotificationService = require("../../utils/notificationService");

// Create Inventory Request
exports.createRequest = async (req, res) => {
  try {
    const {  vendor, item, quantityRequested, reason, priority } = req.body;
    const engineer =  req.user.id

    // Verify engineer exists
    const engineerExists = await ServiceEngineer.findById(engineer);
    if (!engineerExists) {
      return res.status(404).json({
        success: false,
        message: "Engineer not found",
      });
    }

    // Verify vendor exists if provided
    let vendorExists
    if (vendor) {
       vendorExists = await Vendor.findById(vendor);
      if (!vendorExists) {
        return res.status(404).json({
          success: false,
          message: "Vendor not found",
        });
      }
    }

    // Verify product exists
    const product = await Product.findById(item);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Check if product has enough stock
    if (product.stock < quantityRequested) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${product.stock}, Requested: ${quantityRequested}`,
      });
    }

    const request = new InventoryRequest({
      engineer,
      vendor,
      item,
      quantityRequested,
      reason,
      priority: priority || "medium",
    });

    await request.save();

    const populatedRequest = await InventoryRequest.findById(request._id)
      .populate("engineer", "name phone email")
      .populate("vendor", "name phone email businessName")
      .populate("item", "name brand category price stock");

       await NotificationService.notifyInventoryRequest(populatedRequest, vendorExists);

    res.status(201).json({
      success: true,
      message: "Inventory request created successfully",
      data: populatedRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating inventory request",
      error: error.message,
    });
  }
};

// Get All Requests with Filters
exports.getRequests = async (req, res) => {
  try {
    const {
      status,
    
      vendor,
      item,
      priority,
      startDate,
      endDate,
      page,
      limit,
      sortBy,
      sortOrder,
    } = req.query;

    const query = {};

    const   engineer =  req.user.id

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

    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      InventoryRequest.find(query)
        .populate("engineer", "name phone email")
        .populate("vendor", "name phone email businessName")
        .populate("item", "name brand category price stock images")
        .populate("approvedBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      InventoryRequest.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: requests,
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
      message: "Error fetching inventory requests",
      error: error.message,
    });
  }
};

// Get Single Request
exports.getRequest = async (req, res) => {
  try {
    const request = await InventoryRequest.findById(req.params.id)
      .populate("engineer", "name phone email specialization")
      .populate("vendor", "name phone email businessName address")
      .populate("item", "name brand category price stock images description")
      .populate("approvedBy", "name email");

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching request",
      error: error.message,
    });
  }
};

// Update Request (only pending requests)
exports.updateRequest = async (req, res) => {
  try {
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
        message: `Cannot update request with status: ${request.status}`,
      });
    }

    // If updating quantity, check stock availability
    if (req.body.quantityRequested) {
      const product = await Product.findById(request.item);
      if (product && product.stock < req.body.quantityRequested) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock. Available: ${product.stock}, Requested: ${req.body.quantityRequested}`,
        });
      }
    }

    Object.assign(request, req.body);
    await request.save();

    const populatedRequest = await InventoryRequest.findById(request._id)
      .populate("engineer", "name phone email")
      .populate("vendor", "name phone email businessName")
      .populate("item", "name brand category price stock");

    res.status(200).json({
      success: true,
      message: "Request updated successfully",
      data: populatedRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating request",
      error: error.message,
    });
  }
};


// Delete Request (only pending)
exports.deleteRequest = async (req, res) => {
  try {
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
        message: `Cannot delete request with status: ${request.status}`,
      });
    }

    await InventoryRequest.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Request deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting request",
      error: error.message,
    });
  }
};

// Get Pending Requests
exports.getPendingRequests = async (req, res) => {
  try {
    const requests = await InventoryRequest.findPending()
      .populate("engineer", "name phone email")
      .populate("vendor", "name phone email businessName")
      .populate("item", "name brand category price stock");

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching pending requests",
      error: error.message,
    });
  }
};

// Get Requests by Engineer
exports.getRequestsByEngineer = async (req, res) => {
  try {
    const { engineerId } = req.params;

    const requests = await InventoryRequest.findByEngineer(engineerId)
      .populate("vendor", "name phone email businessName")
      .populate("item", "name brand category price stock")
      .populate("approvedBy", "name email");

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching engineer requests",
      error: error.message,
    });
  }
};

// Get Request Statistics
exports.getRequestStats = async (req, res) => {
  try {
    const stats = await InventoryRequest.aggregate([
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          pendingRequests: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          approvedRequests: {
            $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
          },
          rejectedRequests: {
            $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
          },
          issuedRequests: {
            $sum: { $cond: [{ $eq: ["$status", "issued"] }, 1, 0] },
          },
          totalQuantityRequested: { $sum: "$quantityRequested" },
          totalQuantityApproved: { $sum: "$quantityApproved" },
        },
      },
    ]);

    const statusStats = await InventoryRequest.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const priorityStats = await InventoryRequest.aggregate([
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        overall: stats[0] || {},
        byStatus: statusStats,
        byPriority: priorityStats,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching statistics",
      error: error.message,
    });
  }
};
