 const { default: mongoose } = require("mongoose");
const serviceCategoryModel = require("../../models/serviceCategoryModel");
const ServiceRequest = require("../../models/serviceRequestModel");
const amcPlanModel = require("../../models/amcPlanModel");
const createServiceRequest = async (req, res) => {
    try {
        const {
            fullName,
            phoneNumber,
            email,
            pinCode,
            state,
            city,
            serviceType,
            serviceName,
            addressDetails
        } = req.body;

        // Validation
        if (!fullName || fullName.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: "Full name is required"
            });
        }

        if (fullName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name cannot exceed 100 characters"
            });
        }

        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: "Phone number is required"
            });
        }

        if (!/^[0-9]{10}$/.test(phoneNumber)) {
            return res.status(400).json({
                success: false,
                message: "Phone number must be 10 digits"
            });
        }

        if (email && !/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email format"
            });
        }

        if (!pinCode) {
            return res.status(400).json({
                success: false,
                message: "Pin code is required"
            });
        }

        if (!/^[0-9]{6}$/.test(pinCode)) {
            return res.status(400).json({
                success: false,
                message: "Pin code must be 6 digits"
            });
        }

        if (!state || state.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: "State is required"
            });
        }

        if (state.length > 100) {
            return res.status(400).json({
                success: false,
                message: "State cannot exceed 100 characters"
            });
        }

        if (!city || city.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: "City is required"
            });
        }

        if (city.length > 100) {
            return res.status(400).json({
                success: false,
                message: "City cannot exceed 100 characters"
            });
        }

        if (!serviceType) {
            return res.status(400).json({
                success: false,
                message: "Service type is required"
            });
        }

        if (!['Service', 'AMC'].includes(serviceType)) {
            return res.status(400).json({
                success: false,
                message: "Service type must be either 'Service' or 'AMC'"
            });
        }

        if (!serviceName) {
            return res.status(400).json({
                success: false,
                message: "Service name is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(serviceName)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service name ID"
            });
        }

        // Validate addressDetails if provided
        if (addressDetails) {
            if (addressDetails.houseNo && addressDetails.houseNo.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "House number cannot exceed 100 characters"
                });
            }
            if (addressDetails.roadName && addressDetails.roadName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Road name cannot exceed 100 characters"
                });
            }
            if (addressDetails.nearByPlace && addressDetails.nearByPlace.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Near by place cannot exceed 100 characters"
                });
            }
        }

        // Create service request
        const serviceRequest = new ServiceRequest({
            fullName: fullName.trim(),
            phoneNumber: phoneNumber.trim(),
            email: email ? email.trim() : undefined,
            pinCode: pinCode.trim(),
            state: state.trim(),
            city: city.trim(),
            serviceType,
            serviceName,
            addressDetails: addressDetails ? {
                houseNo: addressDetails.houseNo ? addressDetails.houseNo.trim() : undefined,
                roadName: addressDetails.roadName ? addressDetails.roadName.trim() : undefined,
                nearByPlace: addressDetails.nearByPlace ? addressDetails.nearByPlace.trim() : undefined
            } : undefined
        });

        await serviceRequest.save();

        res.status(201).json({
            success: true,
            message: "Service request created successfully",
            data: serviceRequest
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: Object.values(error.errors).map(err => err.message).join(', ')
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};

const getServiceTypes = async (req, res) => {
    try {
        const serviceTypes = await ServiceRequest.schema.paths?.serviceType?.enumValues || [];
        res.json({ success: true, message: "Service types fetched successfully", data: serviceTypes });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
};

const getServiceNames = async (req, res) => {
  try {
    const serviceType = req.params.serviceType;

    if (!['Service', 'AMC'].includes(serviceType)) {
      return res.status(400).json({
        success: false,
        message: "Service type must be either 'Service' or 'AMC'"
      });
    }

    let serviceNames = [];

    if (serviceType === 'Service') {
      serviceNames = await serviceCategoryModel.aggregate([
        { $match: { isDelete: false } },
        {
          $group: {
            _id: "$name",            // group by name
            doc: { $first: "$$ROOT" } // take first full document
          }
        },
        { $replaceRoot: { newRoot: "$doc" } }, // restore original document
        { $project: { name: 1 } } // return only _id + name
      ]);
    } 
    else if (serviceType === 'AMC') {
      serviceNames = await amcPlanModel.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: "$name",
            doc: { $first: "$$ROOT" }
          }
        },
        { $replaceRoot: { newRoot: "$doc" } },
        { $project: { name: 1 } }
      ]);
    }

    res.json({
      success: true,
      message: "Service names fetched successfully",
      data: serviceNames
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

module.exports = { createServiceRequest, getServiceTypes, getServiceNames };