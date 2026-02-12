const bcrypt = require("bcryptjs");
const Vendor = require("../../models/vendorModel");
const { generateToken } = require("../../middlewares/authMiddleware");
const uploadToCloudinary = require("../../utils/cloudinary");




// ✅ Regsiter Vendor By it Self
exports.registerVendor = async (req, res) => {
  try {
    let {
      name,
      companyName,
      email,
      phone,
      password,
      businessInfo,
      addressInfo,
      businessDocuments,
      bankDetails
   
    } = req.body;

    if (typeof businessInfo === "string") businessInfo = JSON.parse(businessInfo);
    if (typeof addressInfo === "string") addressInfo = JSON.parse(addressInfo);
    if (typeof businessDocuments === "string") businessDocuments = JSON.parse(businessDocuments);
    if (typeof bankDetails === "string") bankDetails = JSON.parse(bankDetails);

    // ✅ DEFAULT SAFETY
    businessInfo ||= {};
    addressInfo ||= {};
    businessDocuments ||= {};
    bankDetails ||= {};
    console.log(req.body)
    // 1️⃣ Required fields
    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, phone and password are required",
      });
    }

    // 2️⃣ Existing vendor check
    const existingVendor = await Vendor.findOne({
      $or: [{ phone }, ...(email ? [{ email }] : [])],
    });

    if (existingVendor) {
      return res.status(400).json({
        success: false,
        message: "Vendor with this phone or email already exists",
      });
    }

    // 3️⃣ Files
    const gstFile = req.files?.gstFile?.[0];
    const panFile = req.files?.panFile?.[0];
    const aadharFile = req.files?.aadharFile?.[0];

    if (panFile) {
      const upload = await uploadToCloudinary(panFile.path, panFile.originalname);
      businessDocuments.pan = {
        ...(businessDocuments.pan || {}),
        fileUrl: upload.secure_url || upload.url,
      };
    }

    if (aadharFile) {
      const upload = await uploadToCloudinary(aadharFile.path, aadharFile.originalname);
      businessDocuments.aadhar = {
        ...(businessDocuments.aadhar || {}),
        fileUrl: upload.secure_url || upload.url,
      };
    }

    if (gstFile) {
      const upload = await uploadToCloudinary(gstFile.path, gstFile.originalname);
      businessDocuments.gst = {
        ...(businessDocuments.gst || {}),
        fileUrl: upload.secure_url || upload.url,
      };
    }

    // 4️⃣ Create Vendor
    const vendor = new Vendor({
      name,
      companyName,
      email,
      phone,
      password,
      businessInfo,
      addressInfo,
      businessDocuments,
      bankDetails,
     
      status: "active",
      isAccountVerified: false,
      otpVerified: false,
    });

    await vendor.save();

    // 5️⃣ Safe response
    res.status(201).json({
      success: true,
      message: "Vendor registered successfully",
      data: {
        _id: vendor._id,
        name: vendor.name,
        companyName: vendor.companyName,
        email: vendor.email,
        phone: vendor.phone,
        businessInfo: vendor.businessInfo,
        addressInfo: vendor.addressInfo,
        businessDocuments: vendor.businessDocuments,
        bankDetails: vendor.bankDetails,
        status: vendor.status,
        isAccountVerified: vendor.isAccountVerified,
        createdAt: vendor.createdAt,
      },
    });
  } catch (error) {
    console.error("Vendor registration error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};






// ✅ Login Vendor (Basic Example)
exports.loginVendor = async (req, res) => {
  try {
    const { phone, password } = req.body;

    // 1️⃣ Find vendor
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // 2️⃣ Check account verification
    if (!vendor.isAccountVerified) {
      return res.status(403).json({
        success: false,
        message: "Your account is not verified yet. Please contact admin.",
      });
    }

    // 3️⃣ Compare password
    const isMatch = await vendor.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // 4️⃣ Generate token
    const token = generateToken({
      id: vendor._id,
      role: "vendor",
    });

    // 5️⃣ Remove sensitive fields
    vendor.password = undefined;
    vendor.otp = undefined;
    vendor.otpExpires = undefined;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      vendor,
    });

  } catch (error) {
    console.error("Vendor login error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};


// forgot
exports.forgotPasswordOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    // 1. Find manager by email
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      return res.status(404).json({
        success: false,
        error: "vendor not found",
      });
    }

    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // 3. Save OTP & expiry in DB
    vendor.otp = otp;
    vendor.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes
    await vendor.save();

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


exports.verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    // Find manager
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      return res.status(404).json({
        success: false,
        error: "vendor not found",
      });
    }
    console.log(otp, vendor)
    // Check OTP & expiry
    if (
      vendor.otp !== otp ||
      !vendor.otpExpires ||
      vendor.otpExpires < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or expired OTP",
      });
    }

    // Mark OTP as verified
    vendor.otpVerified = true;
    await vendor.save();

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

    // Find vendor
    const vendor = await Vendor.findOne({ phone }).select("+password");
    if (!vendor) {
      return res.status(404).json({
        success: false,
        error: "Vendor not found",
      });
    }

    // Check OTP verification
    if (!vendor.otpVerified) {
      return res.status(400).json({
        success: false,
        error: "OTP verification required",
      });
    }

    // ✅ Set new password (no manual hashing)
    vendor.password = newPassword;

    // Clear OTP data
    vendor.otp = undefined;
    vendor.otpExpires = undefined;
    vendor.otpVerified = false;

    await vendor.save(); // pre-save hook hashes the password

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
};

exports.getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.user.id).select("-password");
    if (!vendor) return res.status(404).json({ message: "vendor not found" });
    res.json({ data: vendor });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateVendor = async (req, res) => {
  try {
    const vendorId = req?.user?.id;

    const updateData = {};
    const parseIfString = (val) => {
      if (typeof val === "string") {
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      }
      return val;
    };

    // Basic fields
    ["name", "companyName", "email", "phone"].forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    // Nested objects
    if (req.body.businessInfo !== undefined) {
      updateData.businessInfo = parseIfString(req.body.businessInfo);
    }

    if (req.body.addressInfo !== undefined) {
      updateData.addressInfo = parseIfString(req.body.addressInfo);
    }

    if (req.body.businessDocuments !== undefined) {
      updateData.businessDocuments = parseIfString(req.body.businessDocuments);
    }

    if (req.body.bankDetails !== undefined) {
      updateData.bankDetails = parseIfString(req.body.bankDetails);
    }
    // // ❌ Remove undefined fields (important)
    // Object.keys(updateData).forEach(
    //   (key) => updateData[key] === undefined && delete updateData[key]
    // );

    // 🔹 Handle file uploads
    const gstFile = req.files?.gstFile?.[0];
    const panFile = req.files?.panFile?.[0];
    const aadharFile = req.files?.aadharFile?.[0];

    // if (!updateData.businessDocuments) {
    //   updateData.businessDocuments = {};
    // }

    if (gstFile) {
      const upload = await uploadToCloudinary(gstFile.path, gstFile.originalname);
      updateData.businessDocuments.gst = {
        ...(updateData.businessDocuments.gst || {}),
        fileUrl: upload?.secure_url || upload?.url,
      };
    }

    if (panFile) {
      const upload = await uploadToCloudinary(panFile.path, panFile.originalname);
      updateData.businessDocuments.pan = {
        ...(updateData.businessDocuments.pan || {}),
        fileUrl: upload?.secure_url || upload?.url,
      };
    }

    if (aadharFile) {
      const upload = await uploadToCloudinary(aadharFile.path, aadharFile.originalname);
      updateData.businessDocuments.aadhar = {
        ...(updateData.businessDocuments.aadhar || {}),
        fileUrl: upload?.secure_url || upload?.url,
      };
    }

    // 🔹 Update vendor
    const vendor = await Vendor.findByIdAndUpdate(
      vendorId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password -otp -otpExpires");

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vendor updated successfully",
      data: vendor,
    });

  } catch (error) {
    console.error("Vendor update error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error",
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

    // Find vendor
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "vendor not found with this mobile number",
      });
    }

    const now = new Date();

    // Prevent frequent OTP resends
    if (vendor.otpExpires && vendor.otpExpires > new Date(now.getTime() - 60 * 1000)) {
      // if last OTP sent less than 60 seconds ago
      return res.status(429).json({
        success: false,
        message: "Please wait at least 1 minute before requesting a new OTP.",
      });
    }

    // ✅ (Optional) Daily resend limit check
    if (!vendor.otpResendCount || !vendor.otpLastSentDate) {
      vendor.otpResendCount = 0;
      vendor.otpLastSentDate = now;
    } else {
      const lastSentDate = new Date(vendor.otpLastSentDate);
      const sameDay =
        lastSentDate.getDate() === now.getDate() &&
        lastSentDate.getMonth() === now.getMonth() &&
        lastSentDate.getFullYear() === now.getFullYear();

      if (!sameDay) {
        // reset counter for new day
        vendor.otpResendCount = 0;
      }
    }

    if (vendor.otpResendCount >= 5) {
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
    vendor.otp = otp;
    vendor.otpExpires = otpExpires;
    vendor.otpVerified = false;
    vendor.otpResendCount = (vendor.otpResendCount || 0) + 1;
    vendor.otpLastSentDate = now;

    await vendor.save();

    // Send OTP via SMS/Email
    // await sendOtpTovendor(vendor.mobile, otp);

    return res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      nextRequestAfter: "1 minute",
      otpExpires,
      otp,
      resendCount: vendor.otpResendCount,
    });
  } catch (error) {
    console.error("Error resending vendor OTP:", error);
    res.status(500).json({
      success: false,
      message: "Server error while resending OTP",
    });
  }
};


exports.changeVendorPassword = async (req, res) => {
  try {
    const vendorId = req.user.id; // from auth middleware
    const { oldPassword, password } = req.body;

    if (!oldPassword || !password) {
      return res.status(400).json({
        success: false,
        message: "Old password and new password are required"
      });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found"
      });
    }

    // Check old password
    const isMatch = await vendor.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Old password is incorrect"
      });
    }

    // // Hash new password
    // const salt = await bcrypt.genSalt(10);
    vendor.password = password;

    await vendor.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });

  } catch (error) {
    console.error("Error changing vendor password:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};