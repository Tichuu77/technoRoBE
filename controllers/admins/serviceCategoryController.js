const ServiceCategory = require("../../models/serviceCategoryModel");

const create = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({
        status: false,
        message: "Name is required",
      });
    }
    const existing = await ServiceCategory.findOne({ name });

    if (existing) {
      return res.status(409).json({
        status: false,
        message: "This service category already exists",
      });
    }

    const createServiceCategory = await ServiceCategory.create({
      name,
    });

    return res.status(201).json({
      status: true,
      message: "Service category created successfully",
      data: createServiceCategory,
    });
  } catch (error) {
    console.error("Create Category Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};

const getAll = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    const categories = await ServiceCategory.find({ isDelete: false })
      .select("-__v")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await ServiceCategory.countDocuments({ isDelete: false });

    if (categories.length === 0) {
      return res.status(404).json({
        status: true,
        message: "No category services found",
        data: [],
      });
    }

    res.status(200).json({
      status: true,
      message: "Successfully fetched category services",
      data: categories,
      pagination: {
        totalItems: total,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        limit: limit,
      },
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }
    if (!name) {
      return res.status(400).json({
        status: false,
        message: "Name is required",
      });
    }

    const findServiceCategory = await ServiceCategory.findById(id);

    if(!findServiceCategory || findServiceCategory.isDelete === true) {
      return res.status(404).json({
        status: false,
        message: "Service Category not found",
      })
    }

    const serviceName = await ServiceCategory.findOne({name});
    console.log(serviceName);
    if(serviceName) {
      return res.status(409).json({
        status: false,
        message: "This Service Category Name already existing",
      })
    }
    
    if(name) {
      findServiceCategory.name = name;
    }
    await findServiceCategory.save();
    res.status(200).json({
      status: true,
      message: "Successfully update the category type",
      data: findServiceCategory,
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const deleteStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }

    const findServiceCategory = await ServiceCategory.findById(id);
    if (!findServiceCategory) {
      return res.status(403).json({
        status: false,
        message: "Service not found",
      });
    }
    if (findServiceCategory.isDelete === true) {
      return res.status(409).json({
        status: false,
        message: "This service category already isActice",
      });
    }

    findServiceCategory.isDelete = true;

    await findServiceCategory.save();
    res.status(200).json({
      status: true,
      message: "Status is change",
      data: findServiceCategory,
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

module.exports = { create, getAll, update, deleteStatus };
