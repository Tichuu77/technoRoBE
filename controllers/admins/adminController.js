// controllers/adminController.js
const Admin = require("../../models/adminModel");
const uploadToCloudinary = require("../../utils/cloudinary");
const bcrypt = require("bcryptjs");
const {
  registerAdmin,
  loginAdmin,
  updateAdmin,
  changePassword,
} = require("../../validations/adminValidation");
const { generateToken } = require("../../middlewares/authMiddleware");
const adminModel = require("../../models/adminModel");

const Customer = require("../../models/customerModel");
const Vendor = require("../../models/vendorModel");
const Engineer = require("../../models/serviceEngineerModel");
const Manufacturer = require("../../models/Manufacturer");
const Order = require("../../models/orderModel");


// controllers/admins/adminController.js

exports.createSuperAdmin = async (req, res) => {
  try {
    const { name, email, mobile, password, secretKey } = req.body;

    // 🔐 Secret key validation
    if (secretKey !== process.env.SUPER_ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: "Invalid secret key",
      });
    }

    // ❗ Allow only one super admin
    const existingSuperAdmin = await adminModel.findOne({ role: "admin" });
    if (existingSuperAdmin) {
      return res.status(400).json({
        success: false,
        message: "Super admin already exists",
      });
    }

    // 👑 Create Super Admin
    // 🔥 password hashing will be handled by schema pre-save hook
    const superAdmin = await adminModel.create({
      name,
      email,
      mobile,
      password, // ← plain password, schema will hash it
      role: "admin",
      status: "active",
      otpVerified: true, // optional: skip OTP for super admin
    });

    // 🔑 Generate token
    const token = generateToken({
      id: superAdmin._id,
      role: superAdmin.role,
    });

    res.status(201).json({
      success: true,
      message: "Super admin created successfully",
      token,
      data: {
        id: superAdmin._id,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



// ✅ Register new admina
exports.register = async (req, res) => {
  try {
    // ✅ Validate body with Joi (if exists)
    const { error } = registerAdmin.validate(req.body);
    if (error)
      return res.status(400).json({ success: false, message: error.message });

    const { name, email, mobile, password, role, permissions } = req.body;

    // ✅ Check if admin already exists
    const exists = await Admin.findOne({
      $or: [{ mobile }, { email }],
    });
    if (exists)
      return res
        .status(400)
        .json({ success: false, message: "Mobile or email already registered" });

    // ✅ Assign default permissions if none provided
    const assignedPermissions =
      permissions && permissions.length > 0 ? permissions : defaultPermissions;

    // ✅ Create admin
    const admin = await Admin.create({
      name,
      email,
      mobile,
      password,
      role,
      permissions: assignedPermissions,
    });

    res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      admin,
    });
  } catch (err) {
    console.error("Register Admin Error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Login
exports.login = async (req, res) => {
  try {
    const { error } = loginAdmin.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { mobile, password } = req.body;
    console.log(req.body, "body")
    const admin = await Admin.findOne({ mobile }).select("+password");
    if (!admin) return res.status(404).json({ success: false, message: "Admin not found" });

    if (admin.status == "inactive") {
      return res.status(404).json({ success: false, message: "Admin is inActive Can not login" });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const token = generateToken({ id: admin._id, role: "admin" });
    res.json({ success: true, message: "Login successful", token, admin });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Get profile
exports.profile = async (req, res) => {
  res.json({ success: true, admin: req.user.doc });
};


exports.update = async (req, res) => {
  try {
    const { id } = req.user;
    const { name, email, mobile } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (mobile) updateData.mobile = mobile;

    // 🔥 Upload image to Cloudinary using YOUR helper
    if (req.file) {
      const cloudinaryResult = await uploadToCloudinary(
        req.file.path,
        req.file.originalname
      );

      updateData.picture = cloudinaryResult.secure_url;
    }

    const admin = await Admin.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found"
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      admin
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


// ✅ Update admin
// exports.update = async (req, res) => {
//   try {
//     const {id} = req.user;
//     const { error } = updateAdmin.validate(req.body);
//     if (error) {
//       return res.status(400).json({ 
//         success: false, 
//         message: error.message 
//       });
//     }
//     const {name, email, mobile} = req.body;
//     const picture = req.file?.path

//     const updateData ={}
//     if(name){
//       updateData.name = name
//     }
//     if(email){
//       updateData.email = email
//     }
//     if(mobile){
//       updateData.mobile = mobile
//     }
//     if(picture){
//       updateData.picture = picture
//     }

//     const admin = await Admin.findByIdAndUpdate(id, 
//       updateData
      
//     );
//     res.json({ 
//       success: true, 
//       message: "Profile updated", 
//       admin 
//     });
//   } catch (err) {
//     res.status(500).json({ 
//       success: false, 
//       message: err.message 
//     });
//   }
// };


exports.subadminUpdate = async (req, res) => {
  try {
    const { error } = updateAdmin.validate(req.body);
    if (error)
      return res
        .status(400)
        .json({ success: false, message: error.message });

    const { password, ...rest } = req.body;

    // Find subadmin
    const subadmin = await Admin.findById(req.params.id);
    if (!subadmin) {
      return res
        .status(404)
        .json({ success: false, message: "Subadmin not found" });
    }

    // If password is provided, hash it before update
    if (password) {
      const salt = await bcrypt.genSalt(10);
      subadmin.password = await bcrypt.hash(password, salt);
    }

    // Update other fields
    Object.assign(subadmin, rest);
    await subadmin.save();

    res.json({
      success: true,
      message: "Subadmin updated successfully",
      subadmin,
    });
  } catch (err) {
    console.error("Error updating subadmin:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};
// ✅ Change password
exports.changePassword = async (req, res) => {
  try {
    const { error } = changePassword.validate(req.body);
    if (error)
      return res.status(400).json({ success: false, message: error.message });

    // ✅ Find the admin and include password
    const admin = await Admin.findById(req.user.id).select("+password");
    if (!admin)
      return res.status(404).json({ success: false, message: "Admin not found" });

    const { oldPassword, newPassword } = req.body;

    // ✅ Compare old password
    const isMatch = await admin.comparePassword(oldPassword);
    if (!isMatch)
      return res
        .status(400)
        .json({ success: false, message: "Old password is incorrect" });

    // ✅ Set new password and save
    admin.password = newPassword;
    await admin.save();

    return res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (err) {
    console.error("Password change error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.getAdminById = async (req, res) => {
  try {
    const { id } = req.params;

    // ✅ Validate ID format
    if (!id || id.length !== 24) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid admin ID format" });
    }

    // ✅ Fetch admin (exclude password & OTP fields)
    const admin = await Admin.findById(id)
      .select("-password -otp -otpExpires -otpResendCount -otpLastSentDate")
      .lean();

    if (!admin) {
      return res
        .status(404)
        .json({ success: false, message: "Admin not found" });
    }

    res.status(200).json({
      success: true,
      message: "Admin fetched successfully",
      admin,
    });
  } catch (error) {
    console.error("Error fetching admin by ID:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error while fetching admin",
    });
  }
};


// ✅ Get all admins
exports.getAllSubAdmins = async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "", role } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    // 🔍 Build search filter
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { role: { $regex: search, $options: "i" } },
      ];
    }

    // 🎯 Filter by role (admin / subadmin)
    if (role) {
      filter.role = role; // exact match (you can also use regex if needed)
    }

    const total = await Admin.countDocuments(filter);

    const subadmins = await Admin.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      message: "Subadmins fetched successfully",
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalRecords: total,
      data: subadmins,
    });
  } catch (error) {
    console.error("Error fetching subadmins:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching subadmins",
      error: error.message,
    });
  }
};

// ✅ Toggle status (active/inactive)
exports.toggleStatus = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ success: false, message: "Admin not found" });

    admin.status = admin.status === "active" ? "inactive" : "active";
    await admin.save();
    res.json({ success: true, message: "Status updated", status: admin.status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Delete admin
exports.remove = async (req, res) => {
  try {
    const admin = await Admin.findByIdAndDelete(req.params.id);
    if (!admin) return res.status(404).json({ success: false, message: "Admin not found" });

    res.json({ success: true, message: "Admin deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// forgot
exports.forgotPasswordOtp = async (req, res) => {
  try {
    const { mobile } = req.body;

    // 1. Find manager by email
    const admin = await Admin.findOne({ mobile });
    if (!admin) {
      return res.status(404).json({
        success: false,
        error: "admin not found",
      });
    }

    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // 3. Save OTP & expiry in DB
    admin.otp = otp;
    admin.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes
    await admin.save();

    // 4. Send OTP email
    // await sendOtpEmail(email, otp);

    // 5. Respond success
    res.status(200).json({
      success: true,
      otp: otp, // for testing, remove in production
      message: "OTP sent to mobile",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};


exports.verifyAdminOtp = async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    // Find manager
    const admin = await Admin.findOne({ mobile });
    if (!admin) {
      return res.status(404).json({
        success: false,
        error: "admin not found",
      });
    }
    console.log(otp, admin)
    // Check OTP & expiry
    if (
      admin.otp !== otp ||
      !admin.otpExpires ||
      admin.otpExpires < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or expired OTP",
      });
    }

    // Mark OTP as verified
    admin.otpVerified = true;
    await admin.save();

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
    const { mobile, newPassword } = req.body;

    // Find manager
    const admin = await Admin.findOne({ mobile }).select("+password");
    if (!admin) {
      return res.status(404).json({
        success: false,
        error: "admin not found",
      });
    }

    // Check if OTP was verified
    if (!admin.otpVerified) {
      return res.status(400).json({
        success: false,
        error: "OTP verification required",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    admin.password = newPassword

    // Clear OTP data & flag
    admin.otp = undefined;
    admin.otpExpires = undefined;
    admin.otpVerified = undefined;

    await admin.save();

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


exports.resendAdminOtp = async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile || !/^\d{10}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number is required",
      });
    }

    // Find admin
    const admin = await Admin.findOne({ mobile });
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found with this mobile number",
      });
    }

    const now = new Date();

    // Prevent frequent OTP resends
    if (admin.otpExpires && admin.otpExpires > new Date(now.getTime() - 60 * 1000)) {
      // if last OTP sent less than 60 seconds ago
      return res.status(429).json({
        success: false,
        message: "Please wait at least 1 minute before requesting a new OTP.",
      });
    }

    // ✅ (Optional) Daily resend limit check
    if (!admin.otpResendCount || !admin.otpLastSentDate) {
      admin.otpResendCount = 0;
      admin.otpLastSentDate = now;
    } else {
      const lastSentDate = new Date(admin.otpLastSentDate);
      const sameDay =
        lastSentDate.getDate() === now.getDate() &&
        lastSentDate.getMonth() === now.getMonth() &&
        lastSentDate.getFullYear() === now.getFullYear();

      if (!sameDay) {
        // reset counter for new day
        admin.otpResendCount = 0;
      }
    }

    if (admin.otpResendCount >= 5) {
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
    admin.otp = otp;
    admin.otpExpires = otpExpires;
    admin.otpVerified = false;
    admin.otpResendCount = (admin.otpResendCount || 0) + 1;
    admin.otpLastSentDate = now;

    await admin.save();

    // Send OTP via SMS/Email
    // await sendOtpToAdmin(admin.mobile, otp);

    return res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      nextRequestAfter: "1 minute",
      otpExpires,
      otp,
      resendCount: admin.otpResendCount,
    });
  } catch (error) {
    console.error("Error resending admin OTP:", error);
    res.status(500).json({
      success: false,
      message: "Server error while resending OTP",
    });
  }
};






// Utility: get month start and end
function getMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return { start, end };
}

function getCurrentAndPreviousMonthRanges() {
  const now = new Date();
  const { start: currentStart, end: currentEnd } = getMonthRange(now);
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const { start: previousStart, end: previousEnd } = getMonthRange(prev);
  return { currentStart, currentEnd, previousStart, previousEnd };
}

// Generic function to compute stats for a model
async function getModelStats(model) {
  const { currentStart, currentEnd, previousStart, previousEnd } =
    getCurrentAndPreviousMonthRanges();

  // Base queries
  const total = await model.countDocuments();
  const active = await model.countDocuments({
    $or: [{ isActive: true }, { status: "active" }],
  });
  const inactive = await model.countDocuments({
    $or: [{ isActive: false }, { status: "inactive" }],
  });

  const newThisMonth = await model.countDocuments({
    createdAt: { $gte: currentStart, $lt: currentEnd },
  });
  const newPreviousMonth = await model.countDocuments({
    createdAt: { $gte: previousStart, $lt: previousEnd },
  });

  const growthAbsolute = newThisMonth - newPreviousMonth;
  const growthPercent =
    newPreviousMonth > 0
      ? Math.round((growthAbsolute / newPreviousMonth) * 10000) / 100
      : null;

  return {
    total,
    active,
    inactive,
    newThisMonth,
    newPreviousMonth,
    growthAbsolute,
    growthPercent,
  };
}


exports.getDashboradStats = async (req, res) => {
  try {
    // Run all queries in parallel for performance
    const [customerStats, vendorStats, engineerStats, manufacturerStats] =
      await Promise.all([
        getModelStats(Customer),
        getModelStats(Vendor),
        getModelStats(Engineer),
        getModelStats(Manufacturer),
      ]);

    // Combine overall stats
    const overall = {
      total:
        customerStats.total +
        vendorStats.total +
        engineerStats.total +
        manufacturerStats.total,
      active:
        customerStats.active +
        vendorStats.active +
        engineerStats.active +
        manufacturerStats.active,
      inactive:
        customerStats.inactive +
        vendorStats.inactive +
        engineerStats.inactive +
        manufacturerStats.inactive,
      newThisMonth:
        customerStats.newThisMonth +
        vendorStats.newThisMonth +
        engineerStats.newThisMonth +
        manufacturerStats.newThisMonth,
      newPreviousMonth:
        customerStats.newPreviousMonth +
        vendorStats.newPreviousMonth +
        engineerStats.newPreviousMonth +
        manufacturerStats.newPreviousMonth,
    };

    const growthAbsolute =
      overall.newThisMonth - overall.newPreviousMonth;
    const growthPercent =
      overall.newPreviousMonth > 0
        ? Math.round((growthAbsolute / overall.newPreviousMonth) * 10000) / 100
        : null;

    return res.json({
      success: true,
      data: {
        customer: customerStats,
        vendor: vendorStats,
        engineer: engineerStats,
        manufacturer: manufacturerStats,
        overall: {
          ...overall,
          growthAbsolute,
          growthPercent,
        },
      },
      generatedAt: new Date(),
    });
  } catch (error) {
    console.error("Dashboard Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
}


exports.getRevenueSummary = async (req, res) => {
  try {
    const { year, month } = req.query;

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const orders = await Order.find({
      orderedDate: { $gte: start, $lt: end }
    }).lean();

    const days = Array.from({ length: 31 }, (_, i) => ({
      day: i + 1,
      sales: 0,
      profit: 0,
    }));

    orders.forEach(order => {
      const dayIndex = new Date(order.orderedDate).getDate() - 1;

      const sales = order.totalAmount || 0;
      const profit = order.subtotal || 0; // because no costPrice exists

      days[dayIndex].sales += sales;
      days[dayIndex].profit += profit;
    });

    return res.status(200).json({
      success: true,
      data: days
    });

  } catch (error) {
    console.error("Revenue Summary Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};
