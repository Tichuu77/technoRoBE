

const { generateToken } = require("../../middlewares/authMiddleware");
const Customer = require("../../models/customerModel")


exports.loginByOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Valid phone number required",
      });
    }

    // 🔹 Check if customer exists
    let customer = await Customer.findOne({ phone, isVerified: true });

    // 🔹 If new user → create temp record
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found or not verified; Please register first",
      });
    }

    // 🔹 Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    customer.otp = otp;
    customer.otpExpires = otpExpires;
    customer.otpResendCount = (customer.otpResendCount || 0) + 1;
    await customer.save();

    // ⚠️ SMS logic here (already in your project)

    res.json({
      success: true,
      message: "OTP sent successfully",
      otpExpires,
      otp, // ❗remove in production
    });
  } catch (error) {
    console.error("OTP Send Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};



exports.verifyLoginOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: "Phone and OTP required",
      });
    }

    let customer = await Customer.findOne({ phone });

    // ❌ If account was deleted (soft delete check)
    if (customer && customer.isDeleted) {
      return res.status(403).json({
        success: false,
        message: "Account has been deleted. Please contact support.",
      });
    }

    // 🔥 AUTO REGISTER (NEW USER)
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // ❌ OTP mismatch / expired
    if (
      !customer.otp ||
      customer.otp !== otp ||
      !customer.otpExpires ||
      customer.otpExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    // ✅ OTP verified → cleanup
    customer.otp = null;
    customer.otpExpires = null;
    customer.otpResendCount = 0;
    customer.otpVerified = true;
    customer.lastLoginAt = new Date();

    await customer.save();

    // 🔐 Generate JWT
    const token = generateToken({ id: customer._id, role: "customer" });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      customer,
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};



exports.registerByOtp = async (req, res) => {
    try {
      const { phone } = req.body;
  
      if (!phone || !/^\d{10}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          message: "Valid phone number required",
        });
      }
  
      // 🔹 Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpires = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
  
      // 🔍 Check existing customer
      let customer = await Customer.findOne({ phone });
  
      // ❌ Agar already verified hai → login flow
      if (customer && !customer.isDeleted && customer.isVerified) {
        return res.status(400).json({
          success: false,
          message: "Phone number already registered. Please login instead.",
        });
      }
  
      if (customer) {
        // 🔁 EXISTING but NOT verified → OTP update
        customer.otp = otp;
        customer.otpExpires = otpExpires;
        await customer.save();
      } else {
        // 🆕 NEW CUSTOMER → create
        customer = await Customer.create({
          phone,
          username: `user_${phone.slice(-4)}_${Date.now().toString().slice(-4)}`,
          otp,
          otpExpires,
        });
      }
  
      // ⚠️ SMS logic here
  
      res.json({
        success: true,
        message: "OTP sent successfully",
        otpExpires,
        otp, // ❗remove in production
      });
  
    } catch (error) {
      console.error("OTP Send Error:", error.message);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
  
exports.registerVerifyOtp = async (req, res) => {
  try {
    let { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: "Phone and OTP are required",
      });
    }

    // 🔧 Normalize inputs
    // phone = phone.trim();
    // otp = String(otp).trim();

    const customer = await Customer.findOne({ phone });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }



    // ❌ OTP not generated
    if (!customer.otp || !customer.otpExpires) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new OTP.",
      });
    }

    // ❌ OTP expired
    if (new Date(customer.otpExpires).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP.",
      });
    }

    // ✅ FIX: Compare OTP as strings (both should be strings)
    if (Number(customer.otp) !== Number(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    // // 🧾 Update basic info
    // if (name) customer.name = name;
    // if (email) customer.email = email;

    // // 📍 Save address once
    // if ((state || city) && (!customer.addresses || customer.addresses.length === 0)) {
    //   customer.addresses = [
    //     {
    //       state,
    //       city,
    //       isDefault: true,
    //     },
    //   ];
    // }

    // ✅ OTP verified
    customer.otp = null;
    customer.otpExpires = null;
    customer.otpResendCount = 0;
    customer.isVerified = true;

    await customer.save();

    // const token = generateToken({
    //   id: customer._id,
    //   role: "customer",
    // });

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      // token,
      customer,
    });

  } catch (error) {
    console.error("Verify OTP Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.registerUserDetails = async (req, res) => {
  try {
    const { phone, name, email, state, city } = req.body;
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required",
      });
    }
    const customer = await Customer.findOne({ phone, isVerified: true });
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found or Not verified",
      });
    }

    const existingEmailUser = await Customer.findOne({ email, _id: { $ne: customer._id } });
    if (existingEmailUser) {
      return res.status(400).json({
        success: false,
        message: "Email is already in use by another account",
      });
    }
    // Update user details  
    if (name) customer.name = name;
    if (email) customer.email = email;


    // 📍 Save address once
    if ((state || city) && (!customer.addresses || customer.addresses.length === 0)) {
      customer.addresses = [
        {
          state,
          city,
          isDefault: true,
        },
      ];
    }
    await customer.save();

    const token = generateToken({
      id: customer._id,
      role: "customer",
    });


    return res.status(200).json({
      success: true,
      token,
      message: "User details updated successfully",
      customer,
    });
  } catch (error) {
    console.error("Update User Details Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}






exports.resendOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number is required",
      });
    }

    // Find customer
    const customer = await Customer.findOne({ phone });
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "customer not found with this mobile number",
      });
    }

    const now = new Date();



    if (
      customer.otpExpires &&
      customer.otpExpires.getTime() - Date.now() > (5 * 60 * 1000 - 60 * 1000)
    ) {
      // OTP was sent less than 60 seconds ago
      return res.status(429).json({
        success: false,
        message: "Please wait at least 1 minute before requesting a new OTP.",
      });
    }

    // ✅ (Optional) Daily resend limit check
    if (!customer.otpResendCount || !customer.otpLastSentDate) {
      customer.otpResendCount = 0;
      customer.otpLastSentDate = now;
    } else {
      const lastSentDate = new Date(customer.otpLastSentDate);
      const sameDay =
        lastSentDate.getDate() === now.getDate() &&
        lastSentDate.getMonth() === now.getMonth() &&
        lastSentDate.getFullYear() === now.getFullYear();

      if (!sameDay) {
        // reset counter for new day
        customer.otpResendCount = 0;
      }
    }

    if (customer.otpResendCount >= 5) {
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
    customer.otp = otp;
    customer.otpExpires = otpExpires;
    customer.otpVerified = false;
    customer.otpResendCount = (customer.otpResendCount || 0) + 1;
    customer.otpLastSentDate = now;

    await customer.save();

    // Send OTP via SMS/Email
    // await sendOtpTocustomer(customer.mobile, otp);

    return res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      nextRequestAfter: "1 minute",
      otpExpires,
      otp,
      resendCount: customer.otpResendCount,
    });
  } catch (error) {
    console.error("Error resending customer OTP:", error);
    res.status(500).json({
      success: false,
      message: "Server error while resending OTP",
    });
  }
};
