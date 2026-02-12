const Manufacturer = require("../../models/Manufacturer");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");





// ============================================
// SANITIZATION HELPERS
// ============================================

const sanitizeInput = (data) => {
    const sanitized = {};

    for (const [key, value] of Object.entries(data)) {
        if (typeof value === "string") {
            sanitized[key] = value.trim();
        } else if (typeof value === "object" && value !== null) {
            sanitized[key] = sanitizeInput(value);
        } else {
            sanitized[key] = value;
        }
    }

    return sanitized;
};



exports.addManufacturerByAdmin = async (req, res) => {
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

    // 2️⃣ Existing manufacturer check
    const existingmanufacturer = await Manufacturer.findOne({
      $or: [{ phone }, ...(email ? [{ email }] : [])],
    });

    if (existingmanufacturer) {
      return res.status(400).json({
        success: false,
        message: "manufacturer with this phone or email already exists",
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

    // 4️⃣ Create manufacturer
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
      isAccountVerified: true,
      otpVerified: false,
      addedBy: req.user.id,
    });

    await manufacturer.save();

    // 5️⃣ Safe response
    res.status(201).json({
      success: true,
      message: "manufacturer registered successfully",
      data: {
        _id: manufacturer._id,
        name: manufacturer.name,
        companyName: manufacturer.companyName,
        email: manufacturer.email,
        phone: manufacturer.phone,
        businessInfo: manufacturer.businessInfo,
        addressInfo: manufacturer.addressInfo,
        businessDocuments: manufacturer.businessDocuments,
        bankDetails: manufacturer.bankDetails,
        status: manufacturer.status,
        isAccountVerified: manufacturer.isAccountVerified,
        createdAt: manufacturer.createdAt,
      },
    });
  } catch (error) {
    console.error("manufacturer registration error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};


// ============================================
// ADDITIONAL: UPDATE MANUFACTURER
// ============================================

exports.updateManufacturer = async (req, res) => {
   try {
      const manufacturerId = req.params.id;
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



// 🔹 Get all (Admin only)
exports.getAllManufacturers = async (req, res) => {
    try {
        let { page = 1, limit = 10, search = "", from, to } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);

        const query = {};

        // 🔍 Search by name or mobile
        if (search) {
            const trimmedSearch = search.trim();

            // If search is numeric (only digits), search phone directly
            if (/^\d+$/.test(trimmedSearch)) {
                query.phone = { $regex: trimmedSearch, $options: "i" };
            } else {
                // Otherwise, search by name or email
                query.$or = [
                    { name: { $regex: trimmedSearch, $options: "i" } },
                    { email: { $regex: trimmedSearch, $options: "i" } }
                ];
            }
        }

        // 📅 Date filter (createdAt)
        if (from && to) {
            query.createdAt = { $gte: new Date(from), $lte: new Date(to) };
        } else if (from) {
            query.createdAt = { $gte: new Date(from) };
        } else if (to) {
            query.createdAt = { $lte: new Date(to) };
        }

        // 📄 Count total documents
        const total = await Manufacturer.countDocuments(query);

        // ⚡ Fetch with pagination
        const all = await Manufacturer.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        res.json({
            success: true,
            data: all,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};


exports.manufacturerGetById = async (req, res) => {
    try {
        const { id } = req.params;

        // 🔍 Validate ObjectId
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid manufacturer ID format",
            });
        }

        // 🔍 Find manufacturer (exclude password & otp fields)
        const manufacturer = await Manufacturer.findById(id)
            .select("-password -otp -otpExpires -otpResendCount -otpLastSentDate");

        if (!manufacturer) {
            return res.status(404).json({
                success: false,
                message: "Manufacturer not found",
            });
        }

        // ✅ Success response
        res.status(200).json({
            success: true,
            message: "Manufacturer fetched successfully",
            data: manufacturer,
        });
    } catch (err) {
        console.error("Error in manufacturerGetById:", err);
        res.status(500).json({
            success: false,
            message: "Server error while fetching manufacturer",
            error: err.message,
        });
    }
};
// 🔹 Delete Manufacturer (Admin only)
exports.deleteManufacturer = async (req, res) => {
    try {
        await Manufacturer.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Deleted successfully" });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.toggleStatus = async (req, res) => {
  try {
    const manufacturer = await Manufacturer.findById(req.params.id);
    if (!manufacturer) return res.status(404).json({ success: false, message: "manufacturer not found" });

    manufacturer.status = manufacturer.status === "active" ? "inactive" : "active";
    await manufacturer.save();
    res.json({ success: true, message: "Status updated", status: manufacturer.status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.toggleVerification = async (req, res) => {
  try {
    const manufacturer = await Manufacturer.findById(req.params.id);
    const Status = req.params.status;
    if (!manufacturer) return res.status(404).json({ success: false, message: "manufacturer not found" });
    if (Status !== "verified" && Status !== "rejected")     {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }
    manufacturer.isAccountVerified = Status === "verified"? true : false;
    manufacturer.verificationStatus = Status;
    await manufacturer.save();
    res.json({ success: true, message: "Verification status updated", isAccountVerified: manufacturer.isAccountVerified });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}