const Service = require("../../models/newServiceModel");
const ServiceCategory = require("../../models/serviceCategoryModel");
const uploadToCloudinary = require("../../utils/cloudinary");

const createService = async (req, res) => {
  try {
    const {
      name,
      price,
      category,
      discount,
      description,
      features,
    } = req.body;

    // Required field validation (proper way)
    if (!name || price === undefined || !category || discount === undefined || !description) {
      return res.status(400).json({
        status: false,
        message: "All fields are required",
      });
    }

    // Price validation
    if (Number(price) < 0) {
      return res.status(400).json({
        status: false,
        message: "Price must be greater than or equal to 0",
      });
    }

    // Discount validation
    if (Number(discount) < 0 || Number(discount) > 100) {
      return res.status(400).json({
        status: false,
        message: "Discount must be between 0 and 100",
      });
    }

    // Description length
    if (description.length > 1000) {
      return res.status(400).json({
        status: false,
        message: "Description must not exceed 1000 characters",
      });
    }

    // Features validation (optional but safe)
    if (features && Array.isArray(features)) {
      for (let f of features) {
        if (f.length > 100) {
          return res.status(400).json({
            status: false,
            message: "Each feature must not exceed 100 characters",
          });
        }
      }
    }

    // Category validation (FIXED)
    const categoryExists = await ServiceCategory.findById(category);

    if (!categoryExists || categoryExists.isDelete === true) {
      return res.status(404).json({
        status: false,
        message: "Category not found",
      });
    }

    // Image Upload
    let images = [];
    if (req.files?.images?.length > 0) {
      for (let file of req.files.images) {
        const upload = await uploadToCloudinary(file.path);
        images.push(upload.secure_url);
      }
    }

    // Create Service
    const service = await Service.create({
      name,
      price,
      discount,
      category: categoryExists._id, // FIXED
      description,
      features: features || [],
      images,
    });

    res.status(201).json({
      status: true,
      message: "New service created successfully",
      data: service,
    });

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
      error: error.message,
    });
  }
};


const viewAllService = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const services = await Service.find({ isDeleted: false })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const totalServices = await Service.countDocuments({ isDeleted: false });

    if (services.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No services found",
        data: [],
      });
    }

    res.status(200).json({
      status: true,
      message: "View all services",
      data: services,
      pagination: {
        totalItems: totalServices,
        currentPage: page,
        totalPages: Math.ceil(totalServices / limit),
        limit: limit,
      },
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const viewServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is requird",
      });
    }
    const findService = await Service.findById(id);
    console.log(findService.isDeleted);

    if (findService.isDeleted !== false) {
      return res.status(403).json({
        status: false,
        message: "Service is not found",
      });
    }

    if (!findService) {
      return res.status(404).json({
        status: false,
        message: "Service not found",
      });
    }

    res.status(200).json({
      status: true,
      message: "View Service by Id",
      data: findService,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }
    const findService = await Service.findById(id);
    if (!findService) {
      return res.status(403).json({
        status: false,
        message: "Service not found",
      });
    }
    if(findService.isDeleted === true) {
      return res.status(409).json({
        status: false,
        message: "Service already Disable",
      })
    }

    findService.isDeleted = true;
    await findService.save();
    res.status(200).json({
      status: true,
      message: "Delete Service",
      data: findService,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateService = async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      discount = 0,
      description,
      features = [],
    } = req.body;
    const { id } = req.params;
    if (!id || id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }

    if (price < 0) {
      return res.status(400).json({
        status: false,
        message: "Price must be greater then 0",
      });
    }

    if (discount < 0 || discount > 100) {
      return res.status(400).json({
        status: false,
        message: "Discount must be 0 - 100",
      });
    }

      if (description.length > 1000) {
        return res.status(400).json({
          status: false,
          message: "Each description must not exceed 1000 characters",
        });
      }
    

    for (let f of features) {
      if (f.length > 100) {
        return res.status(400).json({
          status: false,
          message: "Each feature must not exceed 100 characters",
        });
      }
    }

    let images = [];
    if (req.files?.images?.length > 0) {
      for (let file of req.files.images) {
        const upload = await uploadToCloudinary(file.path);
        images.push(upload.secure_url);
      }
    }

 const findServiceId = await Service.findById(id);
    if (!findServiceId) {
      return res.status(403).json({
        status: false,
        message: "Id not found",
      });
    }

    if (name) {
      findServiceId.name = name;
    }
    if (price) {
      findServiceId.price = price;
    }
    if (category) {
      const findServiceCategory = await ServiceCategory.findById(category);
      // console.log(findServiceCategory)
      if(!findServiceCategory) {
        return res.status(403).json({
            status: false,
            message: "Category Service not found",
        })
      }
      findServiceId.category = category;
    }
    if (discount) {
      findServiceId.discount = discount;
    }

    if (description) {
      findServiceId.description = description;
    }
    if (features) {
      findServiceId.features = features;
    }
    if (images) {
      findServiceId.images = images;
    }

    await findServiceId.save();

    res.status(200).json({
      status: true,
      message: "Update the Service",
      data: findServiceId,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

module.exports = {
  createService,
  viewAllService,
  viewServiceById,
  deleteService,
  updateService,
};
