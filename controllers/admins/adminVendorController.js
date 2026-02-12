
const bcrypt = require("bcryptjs");
const Vendor = require("../../models/vendorModel");

//✅ Add vendor By Admin
exports.addVendorByAdmin = async (req, res) => {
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
      isAccountVerified: true,
      otpVerified: false,
      addedBy: req.user.id,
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




// ✅ Get All Vendors (with pagination, search, filter)
exports.getAllVendors = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10, isAccountVerified } = req.query;

    const query = {};
    if (status) query.status = status;
    if (isAccountVerified) query.isAccountVerified = isAccountVerified;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { companyName: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [vendors, total] = await Promise.all([
      Vendor.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Vendor.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: vendors,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Get Single Vendor by ID
exports.getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor)
      return res.status(404).json({ success: false, message: "Vendor not found" });

    res.json({ success: true, data: vendor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Update Vendor
exports.updateVendor = async (req, res) => {
  try {
    const vendorId = req.params.id;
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

// ✅ Delete Vendor
exports.deleteVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor)
      return res.status(404).json({ success: false, message: "Vendor not found" });

    res.json({ success: true, message: "Vendor deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.toggleStatus = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: "vendor not found" });

    vendor.status = vendor.status === "active" ? "inactive" : "active";
    await vendor.save();
    res.json({ success: true, message: "Status updated", status: vendor.status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// for vendor verification
exports.toggleVerification = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    const Status = req.params.status;
    if (!vendor) return res.status(404).json({ success: false, message: "vendor not found" });
    if (Status !== "verified" && Status !== "rejected")     {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }
    vendor.isAccountVerified = Status === "verified"? true : false;
    vendor.verificationStatus = Status;
    await vendor.save();
    res.json({ success: true, message: "Verification status updated", isAccountVerified: vendor.isAccountVerified });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}