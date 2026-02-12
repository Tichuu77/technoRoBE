const { default: mongoose } = require("mongoose");
const serviceRequestModel = require("../../models/serviceRequestModel");
const { buildPagination } = require("../../utils/pagination");



const getAllServiceRequests = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, status } = req.query;

        let matchStage = {};
        let andConditions = [];

        if (status && status !== "All Status") {
            andConditions.push({ status: status });
        }

        if (search) {
            andConditions.push({
                $or: [
                    { fullName: { $regex: search, $options: "i" } },
                    { phoneNumber: { $regex: search, $options: "i" } },
                    { requestId: { $regex: search, $options: "i" } }
                ]
            });
        }

        if (andConditions.length > 0) {
            matchStage = { $and: andConditions };
        }

        const skip = (page - 1) * limit;

        const pipeline = [
            { $match: matchStage },
            { $sort: { createdAt: -1 } },
            { $skip: parseInt(skip) },
            { $limit: parseInt(limit) },
            {
                $lookup: {
                    from: "servicecategories",
                    localField: "serviceName",
                    foreignField: "_id",
                    as: "serviceCategory",
                    pipeline: [
                        { 
                            $project: {
                                _id: 0,
                                name: 1
                            } 
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: "$serviceCategory",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "amcplans",
                    localField: "serviceName",
                    foreignField: "_id",
                    as: "amcPlan",
                    pipeline: [
                        { 
                            $project: {
                                _id: 0,
                                name: 1
                            } 
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: "$amcPlan",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    requestId: 1,
                    customerName: '$fullName',
                    serviceType: 1,
                    serviceName: {
                        $cond: [
                            { $eq: ["$serviceType", "Service"] }, 
                            "$serviceCategory.name", 
                            "$amcPlan.name"
                        ]
                    },
                    requestDate: 1,
                    status: 1,
                }
            }
        ];

        const serviceRequests = await serviceRequestModel.aggregate(pipeline);
        const totalServiceRequests = await serviceRequestModel.countDocuments(matchStage);

        const pagination = buildPagination(totalServiceRequests, page, limit);

        res.json({ 
            success: true, 
            message: "Service requests fetched successfully", 
            data: serviceRequests, 
            pagination 
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};



const getServiceRequestDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service request ID"
            });
        }

        const pipeline = [
            { $match: { _id: new mongoose.Types.ObjectId(id) } },
            {
                $lookup: {
                    from: "servicecategories",
                    localField: "serviceName",
                    foreignField: "_id",
                    as: "serviceCategory",
                    pipeline: [
                        { 
                            $project: {
                                name: 1
                            } 
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: "$serviceCategory",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "amcplans",
                    localField: "serviceName",
                    foreignField: "_id",
                    as: "amcPlan",
                    pipeline: [
                        { 
                            $project: {
                                name: 1,
                            } 
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: "$amcPlan",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    requestId: 1,
                    fullName: 1,
                    phoneNumber: 1,
                    email: 1,
                    pinCode: 1,
                    state: 1,
                    city: 1,
                    serviceType: 1,
                    serviceName: {
                        $cond: [
                            { $eq: ["$serviceType", "Service"] }, 
                            "$serviceCategory.name", 
                            "$amcPlan.name"
                        ]
                    },
                    addressDetails: 1,
                    requestDate: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1
                }
            }
        ];

        const serviceRequest = await serviceRequestModel.aggregate(pipeline);

        if (!serviceRequest || serviceRequest.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Service request not found"
            });
        }

        res.json({
            success: true,
            message: "Service request details fetched successfully",
            data: serviceRequest[0]
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};

const updateServiceRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service request ID"
            });
        }

        if (!status) {
            return res.status(400).json({
                success: false,
                message: "Status is required"
            });
        }

        const validStatuses = ["New", "In Progress", "Completed", "Cancelled"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Status must be one of: ${validStatuses.join(", ")}`
            });
        }

        const serviceRequest = await serviceRequestModel.findById(id);

        if (!serviceRequest) {
            return res.status(404).json({
                success: false,
                message: "Service request not found"
            });
        }

        serviceRequest.status = status;
        await serviceRequest.save();

        res.json({
            success: true,
            message: "Service request status updated successfully",
            data: serviceRequest
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};
const getAllServiceRequestStatus = async (req, res) => {
    try {
        const status = ["All Status", "New", "In Progress","Completed","Cancelled"];

        if (!status) {
            return res.status(404).json({
                success: false,
                message: "Status not found"
            });
        }

        res.json({
            success: true,
            message: "All Status successfully",
            data: status
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};



module.exports = {
    getAllServiceRequests,
    getServiceRequestDetails,
    updateServiceRequestStatus,
    getAllServiceRequestStatus
}