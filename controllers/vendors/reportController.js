const LeadManagement = require("../../models/LeadManagementModel");
const ServiceEngineer = require("../../models/serviceEngineerModel");
const { ServiceReview } = require("../../models/ServiceReviewSchema");
const mongoose = require("mongoose");


exports.getSummary = async (req, res) => {
    try {
      const vendorId = req.user.id;
  
      const totalLeads = await LeadManagement.countDocuments({
        assignedVendorId: vendorId,
      });
  
      const completedJobs = await LeadManagement.countDocuments({
        assignedVendorId: vendorId,
        status: "completed",
      });
  
      const ratingAgg = await ServiceReview.aggregate([
        { $match: { status: "approved" } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: "$rating" },
          },
        },
      ]);
  
      res.json({
        success: true,
        data: {
          totalLeads,
          completedJobs,
          avgRating: ratingAgg.length
            ? Number(ratingAgg[0].avgRating.toFixed(1))
            : 0,
        },
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  exports.leadsVsCompleted = async (req, res) => {
    try {
      const vendorId = req.user.id;
      const year = Number(req.query.year) || new Date().getFullYear();
  
      const data = await LeadManagement.aggregate([
        {
          $match: {
            assignedVendorId: new mongoose.Types.ObjectId(vendorId),
            createdAt: {
              $gte: new Date(`${year}-01-01`),
              $lte: new Date(`${year}-12-31`),
            },
          },
        },
        {
          $group: {
            _id: { $month: "$createdAt" },
            totalLeads: { $sum: 1 },
            completedJobs: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { "_id": 1 } },
      ]);
  
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  
  exports.topEngineers = async (req, res) => {
    try {
      const vendorId = req.user.id;
      const limit = Number(req.query.limit) || 5;
  
      const data = await LeadManagement.aggregate([
        {
          $match: {
            assignedVendorId: new mongoose.Types.ObjectId(vendorId),
            status: "completed",
            assignedEngineerId: { $ne: null },
          },
        },
        {
          $group: {
            _id: "$assignedEngineerId",
            completedJobs: { $sum: 1 },
          },
        },
        { $sort: { completedJobs: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: "serviceengineers",
            localField: "_id",
            foreignField: "_id",
            as: "engineer",
          },
        },
        { $unwind: "$engineer" },
        {
          $project: {
            _id: 0,
            engineerId: "$engineer._id",
            name: "$engineer.name",
            completedJobs: 1,
          },
        },
      ]);
  
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  
  exports.engineerReport = async (req, res) => {
    try {
      const vendorId = req.user.id;
      const { page = 1, limit = 10, status, search } = req.query;
  
      const matchStage = {
        assignedVendorId: new mongoose.Types.ObjectId(vendorId),
      };
  
      if (status) matchStage.status = status;
  
      const pipeline = [
        { $match: matchStage },
  
        // 🔹 Customer
        {
          $lookup: {
            from: "customers",
            localField: "customer",
            foreignField: "_id",
            as: "customer",
          },
        },
        { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
  
        // 🔹 Service
        {
          $lookup: {
            from: "services",
            localField: "service",
            foreignField: "_id",
            as: "service",
          },
        },
        { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
  
        // 🔹 Engineer
        {
          $lookup: {
            from: "serviceengineers",
            localField: "assignedEngineerId",
            foreignField: "_id",
            as: "engineer",
          },
        },
        { $unwind: { path: "$engineer", preserveNullAndEmptyArrays: true } },
      ];
  
      // 🔍 Search (same filter, no change)
      if (search) {
        pipeline.push({
          $match: {
            $or: [
              { "customer.name": { $regex: search, $options: "i" } },
              { "engineer.name": { $regex: search, $options: "i" } },
            ],
          },
        });
      }
  
      // ✅ FINAL SHAPE (ONLY WHAT UI NEEDS)
      pipeline.push(
        {
          $project: {
            leadId: { $ifNull: ["$orderId", "$_id"] },
            customerName: "$customer.name",
            serviceType: "$service.category",
            productModel: "$service.name",
            dateReceived: "$createdAt",
            assignTo: "$engineer.name",
            status: "$status",
          },
        },
        {
          $facet: {
            data: [
              { $sort: { dateReceived: -1 } },
              { $skip: (Number(page) - 1) * Number(limit) },
              { $limit: Number(limit) },
            ],
            totalCount: [{ $count: "count" }],
          },
        }
      );
  
      const result = await LeadManagement.aggregate(pipeline);
  
      const data = result[0]?.data || [];
      const totalRecords = result[0]?.totalCount[0]?.count || 0;
  
      res.json({
        success: true,
        currentPage: Number(page),
        totalRecords,
        count: data.length,
        data,
      });
    } catch (err) {
      console.error("Engineer Report Error:", err);
      res.status(500).json({ success: false, message: err.message });
    }
  };
  
  