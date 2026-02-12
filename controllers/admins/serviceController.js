const Service = require('../../models/serviceModel');
const uploadToCloudinary = require('../../utils/cloudinary');

// Create Service
exports.createService = async (req, res) => {
    try {

        if (req.body.includedItems && typeof req.body.includedItems === "string") {
            req.body.includedItems = JSON.parse(req.body.includedItems);
          }
      
        let images = [];
        console.log(req.body);

        if (req.files && req.files.images && req.files.images.length > 0) {
            for (let file of req.files.images) {
                const upload = await uploadToCloudinary(file.path, file.originalname);
                const picture = upload?.secure_url || upload?.url;
                images.push(picture);
            }
        }

        req.body.images = images


        const service = new Service(req.body);
        
        await service.save();

        res.status(201).json({
            success: true,
            message: 'Service created successfully',
            data: service
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating service',
            error: error.message
        });
    }
};

// Get All Services with Filtering & Pagination
exports.getAllServices = async (req, res) => {
    try {
        const { category, search, page, limit, sortBy, sortOrder } = req.query;

        const filter = {};
        if (category) filter.category = category;
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
        const skip = (page - 1) * limit;

        const [services, total] = await Promise.all([
            Service.find(filter)
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Service.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            data: services,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching services',
            error: error.message
        });
    }
};

// Get Service by ID
exports.getServiceById = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        res.status(200).json({
            success: true,
            data: service
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching service',
            error: error.message
        });
    }
};

// Update Service
exports.updateService = async (req, res) => {


    try {

        console.log(req.body, "body")
        let existingImgUrls = [];
        if (req.body.exstingImgUrls) {
            try {
                if (typeof req.body.exstingImgUrls === "string") {
                    existingImgUrls = JSON.parse(req.body.exstingImgUrls);
                } else if (Array.isArray(req.body.exstingImgUrls)) {
                    existingImgUrls = req.body.exstingImgUrls;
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

        // Merge existing + new
        const updatedImgUrls = [...existingImgUrls, ...uploadedUrls];

        req.body.images = updatedImgUrls

        const service = await Service.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Service updated successfully',
            data: service
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating service',
            error: error.message
        });
    }
};

// Delete Service
exports.deleteService = async (req, res) => {
    try {
        const service = await Service.findByIdAndDelete(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Service deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting service',
            error: error.message
        });
    }
};

// Get Services by Category
exports.getServicesByCategory = async (req, res) => {
    try {
        const services = await Service.find({ category: req.params.category });

        res.status(200).json({
            success: true,
            count: services.length,
            data: services
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching services by category',
            error: error.message
        });
    }
};


// ✅ GET ALL SERVICE ENGINEERS
exports.getAllEngineers = async (req, res) => {
    try {
      const engineers = await ServiceEngineer
        .find()
        .sort({ createdAt: -1 })
        .select("-password -otp -otpExpires");
  
      res.json({
        success: true,
        count: engineers.length,
        data: engineers,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  };
  
  // ✅ GET ENGINEER BY ID
  exports.getEngineerByIdAdmin = async (req, res) => {
    try {
      const engineer = await ServiceEngineer
        .findById(req.params.id)
        .select("-password -otp -otpExpires");
  
      if (!engineer) {
        return res.status(404).json({
          success: false,
          message: "Service engineer not found",
        });
      }
  
      res.json({
        success: true,
        data: engineer,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  };
  
  // ✅ ACCEPT / REJECT ENGINEER (NO REASON)
  exports.toggleEngineerVerification = async (req, res) => {
    try {
      const { id, status } = req.params;
  
      if (!["verified", "rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status value",
        });
      }
  
      const engineer = await ServiceEngineer.findById(id);
      if (!engineer) {
        return res.status(404).json({
          success: false,
          message: "Service engineer not found",
        });
      }
  
      engineer.verificationStatus = status;
      engineer.isAccountVerified = status === "verified";
  
      await engineer.save();
  
      res.json({
        success: true,
        message: `Engineer ${status} successfully`,
        verificationStatus: engineer.verificationStatus,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  };
  
  // ✅ ACTIVATE / DEACTIVATE ENGINEER (OPTIONAL)
  exports.toggleEngineerStatus = async (req, res) => {
    try {
      const engineer = await ServiceEngineer.findById(req.params.id);
  
      if (!engineer) {
        return res.status(404).json({
          success: false,
          message: "Engineer not found",
        });
      }
  
      engineer.status = engineer.status === "active" ? "inactive" : "active";
      await engineer.save();
  
      res.json({
        success: true,
        message: "Engineer status updated",
        status: engineer.status,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  };
