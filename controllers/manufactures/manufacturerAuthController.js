const bcrypt = require("bcryptjs");
const Manufacturer = require("../../models/Manufacturer");
const { generateToken } = require("../../middlewares/authMiddleware");
const uploadToCloudinary=require("../../utils/cloudinary");


// ✅ Create manufacturer



exports.register = async (req, res) => {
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
      bankDetails,
    } = req.body;
    console.log(req.body);

    // 🔹 Parse JSON strings
    if (typeof businessInfo === "string") businessInfo = JSON.parse(businessInfo);
    if (typeof addressInfo === "string") addressInfo = JSON.parse(addressInfo);
    if (typeof businessDocuments === "string") businessDocuments = JSON.parse(businessDocuments);
    if (typeof bankDetails === "string") bankDetails = JSON.parse(bankDetails);

    businessInfo ||= {};
    addressInfo ||= {};
    businessDocuments ||= {};
    bankDetails ||= {};

    // 🔹 Required fields
    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, phone and password are required",
      });
    }

    // 🔹 Duplicate manufacturer check
    const exists = await Manufacturer.findOne({
      $or: [{ phone }, ...(email ? [{ email }] : [])],
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Manufacturer already exists",
      });
    }

    // 🔹 Handle document numbers safely
 
    const docNumbers = ["aadhar", "pan", "gst"];

    docNumbers.forEach((doc) => {
      if (businessDocuments?.[doc]?.number) {
        businessDocuments[doc].number =
          businessDocuments[doc].number.trim();
      } else {
        delete businessDocuments?.[doc]?.number; // 🔥 avoid null
      }
    });
    // 🔹 Files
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

    // 🔹 Create manufacturer
    const manufacturer = new Manufacturer({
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

    await manufacturer.save();

    return res.status(201).json({
      success: true,
      message: "Manufacturer registered successfully",
      data: manufacturer,
    });
  } catch (error) {
    console.error("manufacturer register error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};




// ✅ Login manufacturer (Basic Example)
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const manufacturer = await Manufacturer.findOne({ phone });

    // ❌ Manufacturer not found
    if (!manufacturer) {
      return res.status(400).json({
        success: false,
        message: "Manufacturer not found",
      });
    }

    // ❌ Account rejected by admin
    if (manufacturer.verificationStatus === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Your registration request was rejected by admin",
      });
    }

    // ⏳ Still pending approval
    if (manufacturer.verificationStatus !== "verified") {
      return res.status(403).json({
        success: false,
        message: "Your account is not verified yet. Please wait for admin approval",
      });
    }

    // 🔑 Password check
    const isMatch = await manufacturer.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // 🔐 Generate token
    manufacturer.password = undefined;
    const token = generateToken({
      id: manufacturer._id,
      role: "manufacturer",
    });

    return res.json({
      success: true,
      message: "Login successful",
      token,
      manufacturer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// forgot
exports.forgotPasswordOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    // 1. Find manager by email
    const manufacturer = await Manufacturer.findOne({ phone });
    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        error: "Manufacturer not found",
      });
    }

    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // 3. Save OTP & expiry in DB
    manufacturer.otp = otp;
    manufacturer.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes
    await manufacturer.save();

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
    const manufacturer = await Manufacturer.findOne({ phone });
    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        error: "manufacturer not found",
      });
    }
    console.log(otp, manufacturer)
    // Check OTP & expiry
    if (
      manufacturer.otp !== otp ||
      !manufacturer.otpExpires ||
      manufacturer.otpExpires < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or expired OTP",
      });
    }

    // Mark OTP as verified
    manufacturer.otpVerified = true;
    await manufacturer.save();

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

    // Find manufacturer
    const manufacturer = await Manufacturer.findOne({ phone }).select("+password");
    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        error: "manufacturer not found",
      });
    }

    // Check OTP verification
    if (!manufacturer.otpVerified) {
      return res.status(400).json({
        success: false,
        error: "OTP verification required",
      });
    }

    // ✅ Set new password (no manual hashing)
    manufacturer.password = newPassword;

    // Clear OTP data
    manufacturer.otp = undefined;
    manufacturer.otpExpires = undefined;
    manufacturer.otpVerified = false;

    await manufacturer.save(); // pre-save hook hashes the password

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

exports.getById = async (req, res) => {
  try {
    const manufacturer = await Manufacturer.findById(req.user.id).select("-password");
    if (!manufacturer) return res.status(404).json({ message: "manufacturer not found" });
    res.json({ data: manufacturer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
try {
    const manufacturerId = req.user.id;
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

    // ✅ ADD HERE
if (updateData.businessDocuments) {
  const docNumbers = ["aadhar", "pan", "gst"];
  docNumbers.forEach((doc) => {
    if (updateData.businessDocuments?.[doc]?.number) {
      updateData.businessDocuments[doc].number =
        updateData.businessDocuments[doc].number.trim().toUpperCase();
    } else {
      delete updateData.businessDocuments?.[doc]?.number;
    }
  });
}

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

    // 🔹 Update manufacturer
    const manufacturer = await Manufacturer.findByIdAndUpdate(
      manufacturerId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password -otp -otpExpires");

    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        message: "manufacturer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "manufacturer updated successfully",
      data: manufacturer,
    });

  } catch (error) {
    console.error("manufacturer update error:", error);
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

    // Find manufacturer
    const manufacturer = await Manufacturer.findOne({ phone });
    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        message: "manufacturer not found with this mobile number",
      });
    }

    const now = new Date();

    // Prevent frequent OTP resends
    if (manufacturer.otpExpires && manufacturer.otpExpires > new Date(now.getTime() - 60 * 1000)) {
      // if last OTP sent less than 60 seconds ago
      return res.status(429).json({
        success: false,
        message: "Please wait at least 1 minute before requesting a new OTP.",
      });
    }

    // ✅ (Optional) Daily resend limit check
    if (!manufacturer.otpResendCount || !manufacturer.otpLastSentDate) {
      manufacturer.otpResendCount = 0;
      manufacturer.otpLastSentDate = now;
    } else {
      const lastSentDate = new Date(manufacturer.otpLastSentDate);
      const sameDay =
        lastSentDate.getDate() === now.getDate() &&
        lastSentDate.getMonth() === now.getMonth() &&
        lastSentDate.getFullYear() === now.getFullYear();

      if (!sameDay) {
        // reset counter for new day
        manufacturer.otpResendCount = 0;
      }
    }

    if (manufacturer.otpResendCount >= 5) {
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
    manufacturer.otp = otp;
    manufacturer.otpExpires = otpExpires;
    manufacturer.otpVerified = false;
    manufacturer.otpResendCount = (manufacturer.otpResendCount || 0) + 1;
    manufacturer.otpLastSentDate = now;

    await manufacturer.save();

    // Send OTP via SMS/Email
    // await sendOtpTomanufacturer(manufacturer.mobile, otp);

    return res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      nextRequestAfter: "1 minute",
      otpExpires,
      otp,
      resendCount: manufacturer.otpResendCount,
    });
  } catch (error) {
    console.error("Error resending manufacturer OTP:", error);
    res.status(500).json({
      success: false,
      message: "Server error while resending OTP",
    });
  }
};


exports.changePassword = async (req, res) => {
    try {
        const manufacturerId = req.user.id; // from auth middleware
        const { oldPassword, password } = req.body;

        if (!oldPassword || !password) {
            return res.status(400).json({
                success: false,
                message: "Old password and  password are required"
            });
        }

        const manufacturer = await Manufacturer.findById(manufacturerId);
        if (!manufacturer) {
            return res.status(404).json({
                success: false,
                message: "manufacturer not found"
            });
        }

        // Check old password
        const isMatch = await manufacturer.comparePassword(oldPassword);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Old password is incorrect"
            });
        }

        // // Hash new password
        // const salt = await bcrypt.genSalt(10);
        manufacturer.password = password;

        await manufacturer.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Error changing manufacturer password:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};