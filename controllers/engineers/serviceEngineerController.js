// controllers/serviceEngineerController.js
const ServiceEngineer = require("../../models/serviceEngineerModel");

const LeadManagement = require("../../models/LeadManagementModel");

const InventoryRequest = require("../../models/inventoryRequestModel");
const mongoose = require("mongoose");


const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken");
const { updateEngineerValidation } = require("../../validations/serviceEngineerValidation");



exports.loginEngineer = async (req, res) => {
  try {
    const { phone, password } = req.body;

    // 1️⃣ Validate input
    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        error: "Please provide phone and password",
      });
    }

    // 2️⃣ Find engineer
    const engineer = await ServiceEngineer
      .findOne({ phone })
      .select("+password");

    if (!engineer) {
      return res.status(404).json({
        success: false,
        error: "Engineer not found",
      });
    }

    // 🔒 3️⃣ ADMIN APPROVAL CHECK (🔥 NEW)
    if (engineer.verificationStatus === "rejected") {
      return res.status(403).json({
        success: false,
        error: "Your registration was rejected by admin",
      });
    }

    if (engineer.verificationStatus !== "verified") {
      return res.status(403).json({
        success: false,
        error: "Your account is pending admin approval",
      });
    }

    // 4️⃣ Password check
    const isMatch = await bcrypt.compare(password, engineer.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }

    // 5️⃣ Generate token
    const token = jwt.sign(
      { id: engineer._id, role: "engineer" },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
    );

    const engineerObj = engineer.toObject();
    delete engineerObj.password;

    // 6️⃣ Success response
    res.status(200).json({
      success: true,
      token,
      data: engineerObj,
    });

  } catch (err) {
    console.log(err, "err");
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};


exports.updatePasswordOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    // 1. Find manager by email
    const engineer = await ServiceEngineer.findOne({ phone });
    if (!engineer) {
      return res.status(404).json({
        success: false,
        error: "engineer not found",
      });
    }

    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // 3. Save OTP & expiry in DB
    engineer.otp = otp;
    engineer.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes
    await engineer.save();

    // 4. Send OTP email
    // await sendOtpEmail(email, otp);

    // 5. Respond success
    res.status(200).json({
      success: true,
      otp: otp, // for testing, remove in production
      message: "OTP sent to phone",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};


exports.verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    // Find manager
    const engineer = await ServiceEngineer.findOne({ phone });
    if (!engineer) {
      return res.status(404).json({
        success: false,
        error: "engineer not found",
      });
    }

    // Check OTP & expiry
    if (
      engineer.otp !== otp ||
      !engineer.otpExpires ||
      engineer.otpExpires < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or expired OTP",
      });
    }

    // Mark OTP as verified
    engineer.otpVerified = true;
    await engineer.save();

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { phone, newPassword } = req.body;

    // Find manager
    const engineer = await ServiceEngineer.findOne({ phone }).select("+password");
    if (!engineer) {
      return res.status(404).json({
        success: false,
        error: "engineer not found",
      });
    }

    // Check if OTP was verified
    if (!engineer.otpVerified) {
      return res.status(400).json({
        success: false,
        error: "OTP verification required",
      });
    }

    // // Hash new password
    // const salt = await bcrypt.genSalt(10);
    // engineer.password = await bcrypt.hash(newPassword, salt);
    
    engineer.password = newPassword;

    // Clear OTP data & flag
    engineer.otp = undefined;
    engineer.otpExpires = undefined;
    engineer.otpVerified = undefined;

    await engineer.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = req?.user?.id;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Phone, old password, and new password are requichred",
      });
    }

    // Find engineer by phone
    const engineer = await ServiceEngineer.findById(req.user.id).select("+password");
    if (!engineer) {
      return res.status(404).json({
        success: false,
        message: "Engineer not found",
      });
    }

    // Verify old password
    const isMatch = await bcrypt.compare(oldPassword, engineer.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Old password is incorrect",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    engineer.password = await bcrypt.hash(newPassword, salt);


    await engineer.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Change Password Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.resendOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number is required",
      });
    }

    // Find engineer
    const engineer = await ServiceEngineer.findOne({ phone });
    if (!engineer) {
      return res.status(404).json({
        success: false,
        message: "engineer not found with this mobile number",
      });
    }

    const now = new Date();

    // Prevent frequent OTP resends
    if (engineer.otpExpires && engineer.otpExpires > new Date(now.getTime() - 60 * 1000)) {
      // if last OTP sent less than 60 seconds ago
      return res.status(429).json({
        success: false,
        message: "Please wait at least 1 minute before requesting a new OTP.",
      });
    }

    // ✅ (Optional) Daily resend limit check
    if (!engineer.otpResendCount || !engineer.otpLastSentDate) {
      engineer.otpResendCount = 0;
      engineer.otpLastSentDate = now;
    } else {
      const lastSentDate = new Date(engineer.otpLastSentDate);
      const sameDay =
        lastSentDate.getDate() === now.getDate() &&
        lastSentDate.getMonth() === now.getMonth() &&
        lastSentDate.getFullYear() === now.getFullYear();

      if (!sameDay) {
        // reset counter for new day
        engineer.otpResendCount = 0;
      }
    }

    if (engineer.otpResendCount >= 5) {
      return res.status(429).json({
        success: false,
        message: "You have reached the maximum OTP resend limit for today.",
      });
    }

    // ✅ Generate new OTP
    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(now.getTime() + 5 * 60 * 1000); // 5 min validity

    // Save and update counters
    engineer.otp = otp;
    engineer.otpExpires = otpExpires;
    engineer.otpVerified = false;
    engineer.otpResendCount = (engineer.otpResendCount || 0) + 1;
    engineer.otpLastSentDate = now;

    await engineer.save();

    // Send OTP via SMS/Email
    // await sendOtpToengineer(engineer.mobile, otp);

    return res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      nextRequestAfter: "1 minute",
      otpExpires,
      otp,
      resendCount: engineer.otpResendCount,
    });
  } catch (error) {
    console.error("Error resending engineer OTP:", error);
    res.status(500).json({
      success: false,
      message: "Server error while resending OTP",
    });
  }
};

exports.getEngineerDashboard = async (req, res) => {
  try {
    const engineerId  = req.user.id;

    // Verify engineer exists
    const engineer = await ServiceEngineer.findById(engineerId);
    if (!engineer) {
      return res.status(404).json({
        success: false,
        message: "Engineer not found",
      });
    }

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Parallel queries for better performance
    const [
      totalAssignedLeads,
      completedLeads,
      pendingLeads,
      todayLeads,
      todayLeadsList,
      recentCompletedLeads,
      upcomingLeads,
      inventoryStats,
    ] = await Promise.all([
      // 1. Total assigned leads till date
      LeadManagement.countDocuments({
        assignedEngineerId: engineerId,
      }),

      // 2. Completed leads
      LeadManagement.countDocuments({
        assignedEngineerId: engineerId,
        status: "completed",
      }),

      // 3. Pending leads (progress + pending status)
      LeadManagement.countDocuments({
        assignedEngineerId: engineerId,
        status: { $in: ["pending", "progress"] },
      }),

      // 4. Today's tasks/leads count
      LeadManagement.countDocuments({
        assignedEngineerId: engineerId,
        serviceDate: { $gte: today, $lt: tomorrow },
      }),

      // 5. Today's leads list with full details
      LeadManagement.find({
        assignedEngineerId: engineerId,
        serviceDate: { $gte: today, $lt: tomorrow },
      })
        .populate("service", "name description category price")
        .populate("customer", "name phone email address")
        .populate("assignedVendorId", "name phone companyName")
        .sort({ serviceTime: 1 })
        .lean(),

      // 6. Recent completed leads (last 5)
      LeadManagement.find({
        assignedEngineerId: engineerId,
        status: "completed",
      })
        .populate("service", "name category")
        .populate("customer", "name phone")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),

      // 7. Upcoming leads (next 7 days)
      LeadManagement.find({
        assignedEngineerId: engineerId,
        status: { $in: ["pending", "progress"] },
        serviceDate: { $gte: tomorrow, $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      })
        .populate("service", "name category")
        .populate("customer", "name phone")
        .sort({ serviceDate: 1 })
        .limit(10)
        .lean(),

      // 8. Inventory request stats
      InventoryRequest.aggregate([
        { $match: { engineer: new mongoose.Types.ObjectId(engineerId) } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Calculate additional metrics
    const completionRate =
      totalAssignedLeads > 0
        ? ((completedLeads / totalAssignedLeads) * 100).toFixed(1)
        : 0;

    const activeLeadsCount = totalAssignedLeads - completedLeads;

    // Format inventory stats
    const inventoryRequestStats = {
      pending: 0,
      approved: 0,
      rejected: 0,
      issued: 0,
    };

    inventoryStats.forEach((stat) => {
      inventoryRequestStats[stat._id] = stat.count;
    });

    // Get performance metrics (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const last30DaysStats = await LeadManagement.aggregate([
      {
        $match: {
          assignedEngineerId: new mongoose.Types.ObjectId(engineerId),
          updatedAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const monthlyPerformance = {
      completed: 0,
      pending: 0,
      progress: 0,
      cancelled: 0,
    };

    last30DaysStats.forEach((stat) => {
      monthlyPerformance[stat._id] = stat.count;
    });

    // Response
    res.status(200).json({
      success: true,
      data: {
        engineer: {
          id: engineer._id,
          name: engineer.name,
          phone: engineer.phone,
          email: engineer.email,
          specialization: engineer.specialization,
        },
        stats: {
          totalAssignedLeads,
          completedLeads,
          pendingLeads,
          activeLeads: activeLeadsCount,
          todayLeads: todayLeads,
          completionRate: `${completionRate}%`,
        },
        todayLeadsList: todayLeadsList.map((lead) => ({
          id: lead._id,
          service: lead.service?.name,
          serviceCategory: lead.service?.category,
          customer: {
            name: lead.customer?.name,
            phone: lead.customer?.phone,
            address: lead.customer?.address?.fullAddress ||
              `${lead.customer?.address?.street}, ${lead.customer?.address?.city}`,
          },
          serviceTime: lead.serviceTime,
          status: lead.status,
          priority: lead.priority,
          vendor: lead.assignedVendorId?.businessName || lead.assignedVendorId?.name,
          notes: lead.notes,
        })),
        recentCompleted: recentCompletedLeads.map((lead) => ({
          id: lead._id,
          service: lead.service?.name,
          customer: lead.customer?.name,
          completedDate: lead.updatedAt,
        })),
        upcomingLeads: upcomingLeads.map((lead) => ({
          id: lead._id,
          service: lead.service?.name,
          customer: lead.customer?.name,
          serviceDate: lead.serviceDate,
          status: lead.status,
        })),
        inventoryRequests: inventoryRequestStats,
        monthlyPerformance,
      },
    });
  } catch (error) {
    console.error("Error fetching engineer dashboard:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching dashboard data",
      error: error.message,
    });
  }
};


exports.acceptOrRejectLeadsByEngineer = async (req, res) => {
  try {

  } catch (err) {

  }
}

exports.getEngineerById = async (req, res) => {
  try {
    const engineer = await ServiceEngineer.findById(req.user.id).select("-password");
    if (!engineer) return res.status(404).json({ message: "Engineer not found" });
    res.json({ data: engineer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateEngineer = async (req, res) => {
  try {
    // 🧾 Validate request body
    const { error } = updateEngineerValidation.validate(req.body);
    if (error)
      return res.status(400).json({ success: false, message: error.message });

    const updateData = { ...req.body };

    // 🔒 Hash password if present
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const engineer = await ServiceEngineer.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    if (!engineer)
      return res
        .status(404)
        .json({ success: false, message: "Engineer not found" });

    res.json({
      success: true,
      message: "Engineer updated successfully",
      data: engineer,
    });
  } catch (err) {
    console.error("Engineer update error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.sendRegisterOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    let engineer = await ServiceEngineer.findOne({ phone });

    // first time registration
    if (!engineer) {
      engineer = await ServiceEngineer.create({
        phone,
        verificationStatus: "pending",
        isAccountVerified: false,
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    engineer.otp = otp;
    engineer.otpExpires = Date.now() + 5 * 60 * 1000;
    engineer.otpVerified = false;

    await engineer.save();

    res.json({
      success: true,
      otp, // ⚠️ testing only
      message: "OTP sent for registration",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.verifyRegisterOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    const engineer = await ServiceEngineer.findOne({ phone });
    if (!engineer) {
      return res.status(404).json({
        success: false,
        message: "Engineer not found",
      });
    }

    if (
      engineer.otp !== otp ||
      !engineer.otpExpires ||
      engineer.otpExpires < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    engineer.otpVerified = true;
    await engineer.save();

    res.json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.registerEngineer = async (req, res) => {
  try {
    const { phone } = req.body;

    const engineer = await ServiceEngineer.findOne({ phone });

    if (!engineer || !engineer.otpVerified) {
      return res.status(400).json({
        success: false,
        message: "OTP verification required",
      });
    }

    // ✅ Identity + Skills + Location + KYC + Payment
    Object.assign(engineer, req.body);

    engineer.verificationStatus = "pending";
    engineer.isAccountVerified = false;

    await engineer.save();

    res.json({
      success: true,
      _id:engineer._id,
      message: "Registration completed. Waiting for admin approval",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
