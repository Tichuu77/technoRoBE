const mongoose = require("mongoose");
const LeadManagement = require("../../models/LeadManagementModel");
const ServiceEngineer = require("../../models/serviceEngineerModel");
const Product = require("../../models/productModel");
const Order = require("../../models/orderModel");

exports.getVendorDashboard = async (req, res) => {
  try {
    const { month, year } = req.query;

    // ===============================
    // VENDOR ID
    // ===============================
    const vendorId =
      req.user.role === "vendor"
        ? new mongoose.Types.ObjectId(req.user.id)
        : null;

    const leadFilter = vendorId ? { assignedVendorId: vendorId } : {};

    // ===============================
    // 1️⃣ TOP CARDS (COUNTS)
    // ===============================
    const [
      totalLeads,
      assignedLeads,
      pendingLeads,
      completedJobs,
      totalEngineers,
      totalProducts,
      totalOrders,
    ] = await Promise.all([
      LeadManagement.countDocuments(leadFilter),

      LeadManagement.countDocuments({
        ...leadFilter,
        assignedEngineerId: { $ne: null },
      }),

      LeadManagement.countDocuments({
        ...leadFilter,
        status: "pending",
      }),

      LeadManagement.countDocuments({
        ...leadFilter,
        status: "completed",
      }),

      ServiceEngineer.countDocuments(
        vendorId ? { vendor: vendorId } : {}
      ),

      Product.countDocuments(
        vendorId ? { addedBy: vendorId } : {}
      ),

      Order.countDocuments(
        vendorId ? { vendor: vendorId } : {}
      ),
    ]);

    // ===============================
    // 2️⃣ DATE FILTER (MONTH + YEAR)
    // ===============================
    let dateFilter = {};

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);

      dateFilter.createdAt = {
        $gte: startDate,
        $lte: endDate,
      };
    }

    // ===============================
    // 3️⃣ REVENUE SUMMARY (DAY BY DAY)
    // ===============================
    const rawRevenue = await LeadManagement.aggregate([
      {
        $match: {
          ...leadFilter,
          ...dateFilter,
          status: "completed",
          "payment.status": "paid",
        },
      },
      {
        $group: {
          _id: {
            day: { $dayOfMonth: "$createdAt" },
          },
          sales: { $sum: "$totalAmount" },
          cost: { $sum: "$subtotal" },
        },
      },
      {
        $project: {
          _id: 0,
          day: "$_id.day",
          sales: 1,
          profit: { $subtract: ["$sales", "$cost"] },
        },
      },
      { $sort: { day: 1 } },
    ]);

    // ===============================
    // 4️⃣ FILL MISSING DAYS (0 DATA)
    // ===============================
    let revenueSummary = rawRevenue;

    if (month && year) {
      const daysInMonth = new Date(year, month, 0).getDate();
      const revenueMap = {};

      rawRevenue.forEach((d) => {
        revenueMap[d.day] = d;
      });

      revenueSummary = [];

      for (let day = 1; day <= daysInMonth; day++) {
        revenueSummary.push({
          day,
          sales: revenueMap[day]?.sales || 0,
          profit: revenueMap[day]?.profit || 0,
        });
      }
    }

    // ===============================
    // FINAL RESPONSE
    // ===============================
    res.status(200).json({
      success: true,
      data: {
        totalLeads,
        assignedLeads,
        pendingLeads,
        completedJobs,
        totalEngineers,
        totalProducts,
        totalOrders,
        revenueSummary,
      },
    });
  } catch (error) {
    console.error("Vendor dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Dashboard data fetch failed",
      error: error.message,
    });
  }
};
