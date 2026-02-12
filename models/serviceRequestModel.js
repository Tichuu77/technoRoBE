const mongoose = require("mongoose");

const ServiceRequestSchema = new mongoose.Schema({
    requestId: {
        type: String,
        unique: true,
    },
    fullName: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, "Name cannot exceed 100 characters"],
    },
    phoneNumber: {
        type: String,
        required: true,
        trim: true,
        match: [/^[0-9]{10}$/, "Phone number must be 10 digits"],
    },
    email: {
        type: String,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    pinCode: {
        type: String,
        required: true,
        trim: true,
        match: [/^[0-9]{6}$/, "Pin code must be 6 digits"],
    },
    state: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, "State cannot exceed 100 characters"],
    },
    city: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, "City cannot exceed 100 characters"],
    },
    serviceType: {
        type: String,
        required: true,
        enum: ['Service', 'AMC'],
    },
    serviceName: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    addressDetails: {
        houseNo: {
            type: String,
            trim: true,
            maxlength: [100, "House number cannot exceed 100 characters"],
        },
        roadName: {
            type: String,
            trim: true,
            maxlength: [100, "Road name cannot exceed 100 characters"],
        },
        nearByPlace: {
            type: String,
            trim: true,
            maxlength: [100, "Near by place cannot exceed 100 characters"],
        }
    },
    requestDate: {
        type: Date,
        default: Date.now,
        required: true,
    },
    status: {
        type: String,
        enum: ["New", "In Progress", "Completed", "Cancelled"],
        default: "New",
    },
}, {
    timestamps: true,
});

// Pre-validate hook to generate requestId BEFORE validation
ServiceRequestSchema.pre('validate', async function (next) {
    if (!this.isNew || this.requestId) {
        return next();
    }

    try {
        const lastRequest = await this.constructor.findOne()
            .sort({ createdAt: -1 })
            .select('requestId')
            .lean();

        let newNumber = 1;
        if (lastRequest && lastRequest.requestId) {
            const lastNumber = parseInt(lastRequest.requestId.replace('SR', ''));
            newNumber = lastNumber + 1;
        }

        this.requestId = `SR${String(newNumber).padStart(3, '0')}`;
        next();
    } catch (error) {
        next(error);
    }
});

ServiceRequestSchema.index({ serviceCategoryOrPlanName: 1 });
ServiceRequestSchema.index({ fullName : 1,status: 1, createdAt: -1 });
ServiceRequestSchema.index({requestId: 1});
module.exports = mongoose.model("ServiceRequest", ServiceRequestSchema);