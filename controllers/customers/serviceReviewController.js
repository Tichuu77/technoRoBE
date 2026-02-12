const { ServiceReview } = require("../../models/ServiceReviewSchema");
const Service = require("../../models/serviceModel");
const mongoose = require("mongoose");

/**
 * Add a new service review
 * POST /api/service-reviews
 */
exports.addServiceReview = async (req, res) => {
  try {
    const { service, rating, comment,title, booking } = req.body;
    const userId = req.user.id; // From auth middleware

    // Check if service exists
    const serviceExists = await Service.findById(service);
    if (!serviceExists) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Check if user already reviewed this service
    const existingReview = await ServiceReview.findOne({
      service,
      user: userId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this service",
      });
    }

    // Create review
    const review = await ServiceReview.create({
      service,
      user: userId,
      rating,
      title:title||"",
      comment,
      // images: images || [],
      booking,
    });

    // Populate user and service details
    await review.populate("user", "name email profileImage");
    await review.populate("service", "name category images price");

    res.status(201).json({
      success: true,
      message: "Service review added successfully",
      data: review,
    });
  } catch (error) {
    console.error("Error adding service review:", error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this service",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error adding service review",
      error: error.message,
    });
  }
};

/**
 * Update a service review
 * PUT /api/service-reviews/:id
 */
exports.updateServiceReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, title, comment, images } = req.body;
    const userId = req.user.id;

    // Find review
    const review = await ServiceReview.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Service review not found",
      });
    }

    // Check if user owns this review
    if (review.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this review",
      });
    }

    // Update fields
    if (rating !== undefined) review.rating = rating;
    if (title !== undefined) review.title = title;
    if (comment !== undefined) review.comment = comment;
    if (images !== undefined) review.images = images;

    await review.save();

    await review.populate("user", "name email profileImage");
    await review.populate("service", "name category images price");

    res.status(200).json({
      success: true,
      message: "Service review updated successfully",
      data: review,
    });
  } catch (error) {
    console.error("Error updating service review:", error);
    res.status(500).json({
      success: false,
      message: "Error updating service review",
      error: error.message,
    });
  }
};

/**
 * Delete a service review
 * DELETE /api/service-reviews/:id
 */
exports.deleteServiceReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role; // Assuming role is in user object

    // Find review
    const review = await ServiceReview.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Service review not found",
      });
    }

    // Check authorization (owner or admin)
    if (
      review.user.toString() !== userId.toString() &&
      userRole !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this review",
      });
    }

    const serviceId = review.service;

    // Delete review
    await ServiceReview.deleteOne({ _id: id });

    // Manually recalculate ratings
    await ServiceReview.calculateServiceRating(serviceId);

    res.status(200).json({
      success: true,
      message: "Service review deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting service review:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting service review",
      error: error.message,
    });
  }
};

/**
 * Get reviews for a specific service
 * GET /api/service-reviews/service/:serviceId
 */
exports.getServiceReviews = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const {
      page = 1,
      limit = 10,
      rating,
      sortBy = "createdAt",
      sortOrder = "desc",
      status = "approved",
    } = req.query;

    // Build query
    const query = {
      service: serviceId,
      status,
    };

    // Filter by rating if provided
    if (rating) {
      query.rating = Number(rating);
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    // Get reviews with pagination
    const [reviews, total, ratingDistribution, stats] = await Promise.all([
      ServiceReview.find(query)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate("user", "name email profileImage")
        .populate("service", "name category images price"),
      ServiceReview.countDocuments(query),
      // Get rating distribution
      ServiceReview.aggregate([
        { 
          $match: { 
            service: new mongoose.Types.ObjectId(serviceId), 
            status: "approved" 
          } 
        },
        {
          $group: {
            _id: "$rating",
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
      ]),
      // Get average rating
      ServiceReview.aggregate([
        { 
          $match: { 
            service: new mongoose.Types.ObjectId(serviceId), 
            status: "approved" 
          } 
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Format rating distribution
    const distribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };
    ratingDistribution.forEach((item) => {
      distribution[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
      ratingDistribution: distribution,
      stats: stats.length > 0 ? {
        averageRating: Math.round(stats[0].averageRating * 10) / 10,
        totalReviews: stats[0].totalReviews,
      } : {
        averageRating: 0,
        totalReviews: 0,
      },
    });
  } catch (error) {
    console.error("Error fetching service reviews:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching service reviews",
      error: error.message,
    });
  }
};

/**
 * Get a single service review by ID
 * GET /api/service-reviews/:id
 */
exports.getServiceReviewById = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await ServiceReview.findById(id)
      .populate("user", "name email profileImage")
      .populate("service", "name category images price description");

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Service review not found",
      });
    }

    res.status(200).json({
      success: true,
      data: review,
    });
  } catch (error) {
    console.error("Error fetching service review:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching service review",
      error: error.message,
    });
  }
};

/**
 * Get reviews by user (My Service Reviews)
 * GET /api/service-reviews/my-reviews
 */
exports.getMyServiceReviews = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    const [reviews, total] = await Promise.all([
      ServiceReview.find({ user: userId })
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate("service", "name category images price"),
      ServiceReview.countDocuments({ user: userId }),
    ]);

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching user service reviews:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching your service reviews",
      error: error.message,
    });
  }
};

/**
 * Get all service reviews (Admin only)
 * GET /api/service-reviews/admin/all
 */
exports.getAllServiceReviews = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      rating,
      sortBy = "createdAt",
      sortOrder = "desc",
      search,
      serviceId,
    } = req.query;

    // Build query
    const query = {};

    if (status) query.status = status;
    if (rating) query.rating = Number(rating);
    if (serviceId) query.service = serviceId;

    // Search in comment or title
    if (search) {
      query.$or = [
        { comment: { $regex: search, $options: "i" } },
        { title: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    const [reviews, total, stats] = await Promise.all([
      ServiceReview.find(query)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate("user", "name email profileImage")
        .populate("service", "name category images"),
      ServiceReview.countDocuments(query),
      // Get stats by status
      ServiceReview.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Format stats
    const statusStats = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    stats.forEach((item) => {
      statusStats[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
      stats: statusStats,
    });
  } catch (error) {
    console.error("Error fetching all service reviews:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching service reviews",
      error: error.message,
    });
  }
};

/**
 * Update service review status (Admin only)
 * PATCH /api/service-reviews/:id/status
 */
exports.updateServiceReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const review = await ServiceReview.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    )
      .populate("user", "name email")
      .populate("service", "name category");

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Service review not found",
      });
    }

    // Recalculate service rating
    await ServiceReview.calculateServiceRating(review.service._id);

    res.status(200).json({
      success: true,
      message: "Service review status updated successfully",
      data: review,
    });
  } catch (error) {
    console.error("Error updating service review status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating service review status",
      error: error.message,
    });
  }
};

/**
 * Get service review statistics
 * GET /api/service-reviews/service/:serviceId/stats
 */
exports.getServiceReviewStats = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const stats = await ServiceReview.aggregate([
      { 
        $match: { 
          service: new mongoose.Types.ObjectId(serviceId), 
          status: "approved" 
        } 
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
          ratings: {
            $push: "$rating"
          }
        },
      },
      {
        $project: {
          _id: 0,
          averageRating: { $round: ["$averageRating", 1] },
          totalReviews: 1,
          ratings: 1
        }
      }
    ]);

    // Get rating distribution
    const distribution = await ServiceReview.aggregate([
      { 
        $match: { 
          service: new mongoose.Types.ObjectId(serviceId), 
          status: "approved" 
        } 
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const ratingDist = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };
    distribution.forEach((item) => {
      ratingDist[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: stats.length > 0 ? {
        ...stats[0],
        ratingDistribution: ratingDist,
      } : {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: ratingDist,
      },
    });
  } catch (error) {
    console.error("Error fetching service review stats:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching service review statistics",
      error: error.message,
    });
  }
};
