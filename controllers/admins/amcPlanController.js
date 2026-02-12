
const amcPlanModel = require("../../models/amcPlanModel");
const uploadToCloudinary = require("../../utils/cloudinary")

const convertDaysToMonths = (days) => {
  const durationMap = {
    90: 3,
    180: 6,
    275: 9,
    365: 12,
    730: 24,
  };

  if (!durationMap[days]) {
    throw new Error("Duration must be valid from 3months to 24 months");
  }

  return durationMap[days];
};

exports.getAllDurations = async (req, res) => {
  try {
    const monthArray = [3, 6, 12, 24];

    const response = monthArray.map(month => ({
      value: month,
      label: `${month} Months`,
    }));

    res.status(200).json({
      success: true,
      data: response
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};




exports.getAllAmcPlans = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const skip = (page - 1) * limit;

    const searchFilter = search
      ? {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ],
      }
      : {};

    const query = {
      isDeleted: false,
      ...searchFilter,
    };

    const [amcPlans, total] = await Promise.all([
      amcPlanModel
        .find(query)
        .select("name price duration discount")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),   // 👈 IMPORTANT (to modify data easily)

      amcPlanModel.countDocuments(query),
    ]);

    // ✅ Convert days → months
    const formattedPlans = amcPlans.map(plan => ({
      ...plan,
      duration: Math.round(plan.duration / 30) + " Months"
    }));

    res.status(200).json({
      success: true,
      data: formattedPlans,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error("Error fetching AMC plans:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};


exports.updateAMCPlan = async (req, res) => {
  try {
    let { id } = req.params;

    const plan = await amcPlanModel.findById(id);

    if (!plan) {
      return res.status(404).json({ message: "Plan not found" });
    }
   
    let existingImgUrls = [];
    if (req.body.existingImgUrls) {
      try {
        if (typeof req.body.existingImgUrls === "string") {
          existingImgUrls = JSON.parse(req.body.existingImgUrls);
        } else if (Array.isArray(req.body.existingImgUrls)) {
          existingImgUrls = req.body.existingImgUrls;
        }
      } catch (err) {
        console.error("Invalid exstingImgUrls format:", err.message);
        existingImgUrls = [];
      }
    }

    // Normalize files (can be single object or array)
    let galleryFiles = [];
    if (req.files && req.files.images) {
      galleryFiles = Array.isArray(req.files.images)
        ? req.files.images
        : [req.files.images];
    }

    // Upload new images if present
    const uploadedUrls = [];
    for (const file of galleryFiles) {
      const uploaded = await uploadToCloudinary(file.path);
      uploadedUrls.push(uploaded.url);
    }


    const updatedImgUrls = [...existingImgUrls, ...uploadedUrls];

    // req.body.images = updatedImgUrls
    if (uploadedUrls.length > 0 || existingImgUrls.length > 0) {
      req.body.images = updatedImgUrls;
    } else {
      delete req.body.images; // don't overwrite with empty

    }

    const allowedFields = ["name", "price", "duration", "description", "discount", "features", "images"];

  
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        plan[field] = req.body[field];
      }
    });

    await plan.save();
    
    res.status(200).json({
      success: true,
      data: plan,
      message: "Plan Updated Successfully",
    })
  } catch (err) {
    console.log(err);
    res.status(500).json({
      sucess: false, message: "Error updating AMC Plan",
      error: err.message
    });
  }
}
exports.createAmcplan = async (req, res) => {
  try {
    let { name, price, duration, discount, description, features } = req.body;

    if (!name || !price || !duration || !discount || !description || !features) {
      return res.status(404).json({
        success: false,
        message: "Field is required"
      })
    }

    const Existing = await amcPlanModel.findOne({ name: name });

    if (Existing) {
      return res.status(409).json({
        success: false,
        message: "Plan Already Exists"
      })
    }

    if (discount < 0 || discount > 100) {
      return res.status(400).json({
        status: false,
        message: "Discount must be between 0 and 100",
      });
    }

    if (description.length > 500) {
      return res.status(400).json({
        status: false,
        message: "Each description must not exceed 500 characters",
      });
    }

    if (duration < 90 || duration > 730) {
      return res.status(403).json({
        success: false,
        message: "Our Plan is From atleast 3months  to 24 months "

      })
    }



    const months = convertDaysToMonths(duration);


    let images = [];
    if (req.files && req.files.images && req.files.images.length > 0) {
      for (let file of req.files.images) {
        const upload = await uploadToCloudinary(file.path);
        images.push(upload.secure_url);
      }
    }
    const data = await amcPlanModel.create({
      name,
      price,
      duration,
      discount,
      description,
      features,
      images,

    })

    return res.status(201).json({
      success: true,
      message: "Plan Created Successfully",
      data,
      months,
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Error in creating plans",
      error: err.message,
    });
  }
}

// Get plan by ID
exports.getamcPlandById = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await amcPlanModel.findById(id);
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found",
      });
    }
    res.status(200).json({
      success: true,
      data: plan,
      message: "Plan fetched successfully",
    });
  } catch (error) {
    console.error("Error fetching plan:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
